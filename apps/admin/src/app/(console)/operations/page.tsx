'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { Ban, RefreshCw, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { QueueTable } from '@/components/queue-table';
import { RequirePermission, useCan, useInvalidate } from '@/components/shell';
import { Alert, Badge, Button, EmptyState, ErrorNotice, PageHeader, Select, Spinner, Table, Td, Th } from '@/components/ui';
import { apiGet, apiPost, errorMessage } from '@/lib/api';
import { t } from '@/lib/i18n';
import type { AdminJobState, AdminQueueJob, FailedRender, QueueCounts } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

export default function OperationsPage() {
  return (
    <RequirePermission permission="admin.read">
      <Operations />
    </RequirePermission>
  );
}

function Operations() {
  const canRetry = useCan('template.manage');
  const canManageJobs = useCan('jobs.manage');
  const invalidate = useInvalidate();
  const [queueFilter, setQueueFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const queues = useQuery({ queryKey: ['admin', 'queues'], queryFn: () => apiGet<QueueCounts>('/admin/queues'), refetchInterval: 10_000 });
  const failed = useQuery({ queryKey: ['admin', 'renders', 'failed'], queryFn: () => apiGet<FailedRender[]>('/admin/renders/failed') });
  const jobs = useQuery({
    queryKey: ['admin', 'jobs', queueFilter, stateFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (queueFilter) params.set('queue', queueFilter);
      if (stateFilter) params.set('state', stateFilter);
      const query = params.toString();
      return apiGet<AdminQueueJob[]>(`/admin/jobs${query ? `?${query}` : ''}`);
    },
    refetchInterval: 15_000,
  });
  const [retried, setRetried] = useState(false);
  const retry = useMutation({
    mutationFn: (id: string) => apiPost(`/admin/renders/${id}/retry`),
    onSuccess: async () => {
      setRetried(true);
      await invalidate(['admin', 'renders', 'failed'], ['admin', 'queues']);
    },
  });
  const jobAction = useMutation({
    mutationFn: ({ job, action }: { job: AdminQueueJob; action: 'retry' | 'requeue' | 'cancel' }) =>
      apiPost(`/admin/jobs/${encodeURIComponent(job.queue)}/${encodeURIComponent(job.id)}/${action}`),
    onSuccess: async () => {
      await invalidate(['admin', 'jobs'], ['admin', 'queues'], ['admin', 'renders', 'failed']);
    },
  });
  const runJobAction = (job: AdminQueueJob, action: 'retry' | 'requeue' | 'cancel') => {
    const confirmation = action === 'cancel' ? 'ops.cancelConfirm' : action === 'requeue' ? 'ops.requeueConfirm' : 'ops.retryConfirm';
    if (window.confirm(t(confirmation))) jobAction.mutate({ job, action });
  };
  const states: AdminJobState[] = ['waiting', 'active', 'delayed', 'failed', 'completed'];

  return (
    <>
      <PageHeader
        title={t('ops.title')}
        subtitle={t('ops.subtitle')}
        actions={
          <Button variant="secondary" onClick={() => Promise.all([queues.refetch(), failed.refetch(), jobs.refetch()])} disabled={queues.isFetching || failed.isFetching || jobs.isFetching}>
            <RefreshCw className="size-4" /> {t('common.refresh')}
          </Button>
        }
      />
      <h2 className="mb-3 text-base font-semibold">{t('overview.queues')}</h2>
      {queues.isPending ? <Spinner /> : null}
      {queues.isError ? <ErrorNotice error={queues.error} /> : null}
      {queues.data ? <QueueTable counts={queues.data} /> : null}

      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-base font-semibold">{t('ops.jobs')}</h2>
        <div className="flex flex-wrap gap-3">
          <label className="min-w-48 text-xs font-semibold text-stone-600">
            {t('queue.name')}
            <Select className="mt-1" value={queueFilter} onChange={(event) => setQueueFilter(event.target.value)}>
              <option value="">{t('common.all')}</option>
              {Object.keys(queues.data ?? {}).map((name) => <option key={name} value={name}>{name}</option>)}
            </Select>
          </label>
          <label className="min-w-40 text-xs font-semibold text-stone-600">
            {t('queue.state')}
            <Select className="mt-1" value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}>
              <option value="">{t('common.all')}</option>
              {states.map((state) => <option key={state} value={state}>{t(`queue.${state}`)}</option>)}
            </Select>
          </label>
        </div>
      </div>
      {jobAction.isError ? <Alert className="mt-3">{errorMessage(jobAction.error, t('common.error'))}</Alert> : null}
      {jobAction.isSuccess ? <Alert tone="success" className="mt-3">{t('ops.jobActionSuccess')}</Alert> : null}
      {jobs.isPending ? <Spinner /> : null}
      {jobs.isError ? <ErrorNotice error={jobs.error} /> : null}
      {jobs.data && jobs.data.length === 0 ? <EmptyState>{t('ops.noJobs')}</EmptyState> : null}
      {jobs.data?.length ? (
        <Table>
          <thead>
            <tr>
              <Th>{t('queue.name')}</Th>
              <Th>{t('queue.job')}</Th>
              <Th>{t('queue.state')}</Th>
              <Th className="text-right">{t('ops.attempts')}</Th>
              <Th>{t('queue.createdAt')}</Th>
              <Th>{t('ops.error')}</Th>
              {canManageJobs ? <Th>{t('queue.actions')}</Th> : null}
            </tr>
          </thead>
          <tbody>
            {jobs.data.map((job) => {
              const canCancel = job.state === 'waiting' || job.state === 'delayed' || (job.state === 'active' && job.queue === 'video-render');
              return (
                <tr key={`${job.queue}:${job.id}`}>
                  <Td className="font-medium">{job.queue}</Td>
                  <Td className="max-w-xs">
                    <p className="font-medium">{job.name}</p>
                    <p className="font-mono text-xs break-all text-stone-500">{job.id}</p>
                  </Td>
                  <Td><Badge tone={job.state === 'failed' ? 'danger' : job.state === 'completed' ? 'success' : 'neutral'}>{t(`queue.${job.state}`)}</Badge></Td>
                  <Td className="text-right tabular-nums">{job.attemptsMade}/{job.maxAttempts}</Td>
                  <Td className="whitespace-nowrap">{formatDateTime(job.createdAt)}</Td>
                  <Td className="max-w-sm">
                    {job.error ? (
                      <details>
                        <summary className="cursor-pointer text-red-800">{t('ops.viewError')}</summary>
                        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-red-800">{job.error}</pre>
                      </details>
                    ) : <span className="text-stone-400">{t('common.none')}</span>}
                  </Td>
                  {canManageJobs ? (
                    <Td>
                      <div className="flex flex-wrap justify-end gap-2">
                        {job.state === 'failed' ? (
                          <Button size="sm" variant="secondary" disabled={jobAction.isPending} onClick={() => runJobAction(job, 'retry')}>
                            <RotateCcw className="size-3.5" /> {t('ops.retryJob')}
                          </Button>
                        ) : null}
                        {job.state === 'delayed' ? (
                          <Button size="sm" variant="ghost" disabled={jobAction.isPending} onClick={() => runJobAction(job, 'requeue')}>
                            {t('ops.requeueJob')}
                          </Button>
                        ) : null}
                        {canCancel ? (
                          <Button size="sm" variant="danger" disabled={jobAction.isPending} onClick={() => runJobAction(job, 'cancel')}>
                            <Ban className="size-3.5" /> {t('ops.cancelJob')}
                          </Button>
                        ) : null}
                      </div>
                    </Td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </Table>
      ) : null}

      <h2 className="mt-8 mb-3 text-base font-semibold">{t('ops.failedRenders')}</h2>
      {retry.isError ? <Alert className="mb-3">{errorMessage(retry.error, t('common.error'))}</Alert> : null}
      {retried && !retry.isError ? (
        <Alert tone="success" className="mb-3">
          {t('ops.retried')}
        </Alert>
      ) : null}
      {failed.isPending ? <Spinner /> : null}
      {failed.isError ? <ErrorNotice error={failed.error} /> : null}
      {failed.data && !failed.data.length ? <EmptyState>{t('ops.noFailures')}</EmptyState> : null}
      {failed.data?.length ? (
        <Table>
          <thead>
            <tr>
              <Th>{t('common.created')}</Th>
              <Th>{t('ops.template')}</Th>
              <Th>{t('ops.error')}</Th>
              <Th className="text-right">{t('ops.attempts')}</Th>
              {canRetry ? <Th /> : null}
            </tr>
          </thead>
          <tbody>
            {failed.data.map((job) => (
              <tr key={job.id}>
                <Td className="whitespace-nowrap">{formatDateTime(job.createdAt)}</Td>
                <Td>
                  <p className="font-medium">{job.templateVersion.template.name}</p>
                  <p className="font-mono text-xs text-stone-500">{job.eventId}</p>
                </Td>
                <Td className="max-w-md">
                  <p className="line-clamp-3 font-mono text-xs break-words text-red-800">{job.error ?? t('common.none')}</p>
                </Td>
                <Td className="text-right tabular-nums">{job.attempts}</Td>
                {canRetry ? (
                  <Td className="text-right">
                    <Button size="sm" variant="secondary" disabled={retry.isPending} onClick={() => retry.mutate(job.id)}>
                      <RotateCcw className="size-3.5" /> {t('common.retry')}
                    </Button>
                  </Td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </Table>
      ) : null}
    </>
  );
}
