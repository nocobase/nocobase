import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';

function Collapsible({
  ...props
}: CollapsiblePrimitive.Root.Props): import('react').ReactElement {
  return <CollapsiblePrimitive.Root data-slot='collapsible' {...props} />;
}

function CollapsibleTrigger({
  ...props
}: CollapsiblePrimitive.Trigger.Props): import('react').ReactElement {
  return (
    <CollapsiblePrimitive.Trigger data-slot='collapsible-trigger' {...props} />
  );
}

function CollapsibleContent({
  ...props
}: CollapsiblePrimitive.Panel.Props): import('react').ReactElement {
  return (
    <CollapsiblePrimitive.Panel data-slot='collapsible-content' {...props} />
  );
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
