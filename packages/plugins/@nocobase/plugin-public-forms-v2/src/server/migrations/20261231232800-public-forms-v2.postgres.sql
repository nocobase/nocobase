-- One-time, manual cutover from the previous standalone plugin on PostgreSQL.
-- Apply in the application's unprefixed schema after disabling the source and before
-- enabling public-forms-v2. Fresh installations use the ordinary collection sync.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '45s';

DO $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM application_plugins WHERE name IN ('secure-forms', 'public-forms-v2') AND enabled) THEN
    RAISE EXCEPTION 'The source and target plugins must both be inactive';
  END IF;
  IF to_regclass('public_forms_v2') IS NOT NULL OR to_regclass('public_forms_v2_uploads') IS NOT NULL THEN
    RAISE EXCEPTION 'Target tables already exist. This cutover does not merge or replace tables.';
  END IF;
END
$guard$;

LOCK TABLE secure_forms, secure_form_uploads IN ACCESS EXCLUSIVE MODE;
CREATE TEMP TABLE pfv2_nodes ON COMMIT DROP AS
  SELECT DISTINCT p.descendant AS uid FROM flow_model_tree_path p JOIN secure_forms f ON p.ancestor = f.key;

DO $verify$
BEGIN
  IF EXISTS (SELECT FROM secure_forms f LEFT JOIN flow_models m ON m.uid = f.key
             WHERE m.options->>'use' IS DISTINCT FROM 'SecureFormDesignModel' OR (to_jsonb(f)->>'draft') IS NOT NULL) THEN
    RAISE EXCEPTION 'Unsupported source design. No forms have been moved.';
  END IF;
  IF EXISTS (SELECT FROM flow_model_tree_path p JOIN pfv2_nodes n ON n.uid = p.descendant
             WHERE NOT EXISTS (SELECT FROM pfv2_nodes a WHERE a.uid = p.ancestor)) THEN
    RAISE EXCEPTION 'A design is also owned by another model';
  END IF;
END
$verify$;

-- Translate model identifiers and their settings only. Never replace labels, text,
-- field names, workflow IDs, form keys, or any values entered by a visitor.
CREATE FUNCTION pg_temp.pfv2_model(doc jsonb, parent_key text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE STRICT AS $fn$
DECLARE
  result jsonb;
BEGIN
  IF jsonb_typeof(doc) = 'object' THEN
    IF parent_key = 'stepParams' AND doc ? 'secureFormSettings' AND doc ? 'publicFormsV2Settings' THEN
      RAISE EXCEPTION 'Ambiguous form settings';
    END IF;
    SELECT jsonb_object_agg(
      CASE WHEN parent_key = 'stepParams' AND k = 'secureFormSettings' THEN 'publicFormsV2Settings' ELSE k END,
      CASE WHEN k = 'use' AND (v #>> '{}') ~ '^SecureForm(Design|Block|Grid|Item|OtherItem|SubForm|SubFormList|SubTable|Cascade|CascadeList|Column|SubmitAction)Model$'
        THEN to_jsonb(regexp_replace(v #>> '{}', '^SecureForm', 'PublicFormV2'))
        ELSE pg_temp.pfv2_model(v, k) END
    ) INTO result FROM jsonb_each(doc) AS item(k, v);
  ELSIF jsonb_typeof(doc) = 'array' THEN
    SELECT jsonb_agg(pg_temp.pfv2_model(v) ORDER BY ord) INTO result
      FROM jsonb_array_elements(doc) WITH ORDINALITY AS item(v, ord);
  END IF;
  RETURN coalesce(result, doc);
END
$fn$;

UPDATE flow_models m SET options = pg_temp.pfv2_model(m.options::jsonb)::json
  FROM pfv2_nodes n WHERE n.uid = m.uid AND m.options::text ~ 'SecureForm|secureFormSettings';
UPDATE secure_forms SET published = jsonb_set(published::jsonb, '{view}', pg_temp.pfv2_model(published::jsonb->'view'), false)::json
  WHERE published::jsonb ? 'view' AND published::jsonb->'view' IS NOT NULL;

DO $rename$
DECLARE
  src text;
  dst text;
  item record;
BEGIN
  FOREACH src IN ARRAY ARRAY['secure_forms','secure_form_uploads'] LOOP
    dst := CASE src WHEN 'secure_forms' THEN 'public_forms_v2' ELSE 'public_forms_v2_uploads' END;
    FOR item IN SELECT conname FROM pg_constraint WHERE conrelid = src::regclass AND starts_with(conname, src || '_') LOOP
      EXECUTE format('ALTER TABLE %I RENAME CONSTRAINT %I TO %I', src, item.conname, dst || substr(item.conname, length(src)+1));
    END LOOP;
    FOR item IN SELECT indexname FROM pg_indexes WHERE schemaname = current_schema() AND tablename = src AND starts_with(indexname, src || '_') LOOP
      EXECUTE format('ALTER INDEX %I RENAME TO %I', item.indexname, dst || substr(item.indexname, length(src)+1));
    END LOOP;
    EXECUTE format('ALTER SEQUENCE %I RENAME TO %I', src || '_id_seq', dst || '_id_seq');
    EXECUTE format('ALTER TABLE %I RENAME TO %I', src, dst);
  END LOOP;
  IF EXISTS (SELECT FROM public_forms_v2 f LEFT JOIN flow_models m ON m.uid = f.key
             WHERE m.options->>'use' IS DISTINCT FROM 'PublicFormV2DesignModel') THEN
    RAISE EXCEPTION 'The new design roots are incomplete';
  END IF;
END
$rename$;
COMMIT;
