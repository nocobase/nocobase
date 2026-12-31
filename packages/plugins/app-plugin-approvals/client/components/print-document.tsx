/**
 * Prints a document as a plain page: its title, facts, content and what happened on it, without the application around
 * it. The page is put beside the application only while the browser's print dialog is open. An extension replaces the
 * button and the page together (`ApprovalClientSlots.documentPrint`).
 */
import { Printer } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';
import type { DocumentDetailActionProps } from '#extensions/slots';
import { errorMessage } from '#lib/errors';
import { formatPeople, formatTime } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { documentStatusKey } from '../../shared/document-status.js';
import type {
  ApprovalDocument,
  ApprovalEventView,
} from '../../shared/views.js';
import { DefaultForm } from './default-form.js';
import { FlowTimeline } from './flow-timeline.js';

export function PrintDocument({
  document,
  loadAllEvents,
  busy,
  toast,
}: DocumentDetailActionProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<readonly ApprovalEventView[]>();
  const open = async (): Promise<void> => {
    setLoading(true);
    try {
      setEvents(await loadAllEvents());
    } catch (error) {
      toast(errorMessage(t, error));
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <Button
        variant='outline'
        size='sm'
        disabled={loading || busy !== null}
        onClick={() => void open()}
      >
        {loading ? <Spinner /> : <Printer aria-hidden />}
        {t('center.detail.print')}
      </Button>
      {events ? (
        <PrintPage
          document={document}
          events={events}
          onDone={() => setEvents(undefined)}
        />
      ) : null}
    </>
  );
}

/** Shown only on paper: on screen the application stays, on paper it is the other way round. */
const PRINT_CSS = `
[data-approval-print] { display: none; }
@media print {
  body > :not([data-approval-print]) { display: none !important; }
  [data-approval-print] { display: block; }
  html, body { height: auto !important; overflow: visible !important; }
}`;

function PrintPage({
  document,
  events,
  onDone,
}: {
  document: ApprovalDocument;
  events: readonly ApprovalEventView[];
  onDone: () => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const finish = (): void => done.current();
    window.addEventListener('afterprint', finish);
    // One frame later, so the page is laid out before the dialog reads it.
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', finish);
    };
  }, []);
  const run = document.run;
  const facts: readonly (readonly [string, string])[] = [
    [t('center.info.approval'), document.name],
    [t('center.info.number'), document.documentNo ?? document.id],
    [t('center.list.applicant'), formatPeople(t, [document.initiator]).text],
    [
      t('center.info.status'),
      t(`center.status.${documentStatusKey(document)}`),
    ],
    [
      t('center.info.submitted'),
      formatTime(run?.startedAt, i18n.language).text,
    ],
    [t('center.info.ended'), formatTime(run?.endedAt, i18n.language).text],
  ];
  return createPortal(
    <div
      data-approval-print
      className='bg-white p-2 text-sm text-black print:[print-color-adjust:exact]'
    >
      <style>{PRINT_CSS}</style>
      <h1 className='text-xl font-semibold'>{document.title}</h1>
      <dl className='mt-4 grid grid-cols-2 gap-x-6 gap-y-1 border-y py-3'>
        {facts
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className='flex gap-2'>
              <dt className='shrink-0 opacity-70'>{label}</dt>
              <dd className='break-words'>{value}</dd>
            </div>
          ))}
      </dl>
      <h2 className='mt-5 mb-3 text-base font-semibold'>
        {t('center.detail.content')}
      </h2>
      <div className='@container/content'>
        <DefaultForm
          fields={document.fields}
          values={document.values}
          attachmentTarget={{
            documentId: document.id,
            approvalKey: document.approvalKey,
          }}
          readOnly
        />
      </div>
      <h2 className='mt-6 mb-3 text-base font-semibold'>
        {t('center.detail.sides.activity')}
      </h2>
      <FlowTimeline document={document} events={events} />
    </div>,
    window.document.body,
  );
}
