import { admin } from './supabase.ts'
import { publishWordPress } from './wordpress.ts'

export async function processDueJobs(limit = 20) {
  const { data: jobs, error } = await admin.rpc('claim_due_publication_jobs', { p_limit: limit })
  if (error) throw new Error('Could not claim due publication jobs: ' + error.message)
  for (const job of jobs ?? []) {
    try {
      const { data: record, error: loadError } = await admin
        .from('publishing_history')
        .select('id,user_id,account_id,platform,content,simulated')
        .eq('id', job.history_id)
        .eq('user_id', job.user_id)
        .single()
      if (loadError || !record) {
        await finishJob(job.job_id, 'failed', 'Publication data could not be loaded.')
        continue
      }
      if (record.simulated) {
        await finishJob(job.job_id, 'published', null)
        continue
      }
      if (record.platform !== 'wordpress' || !record.account_id) {
        await finishJob(job.job_id, 'failed', 'No live publisher is configured for this destination.')
        continue
      }
      const outcome = await publishWordPress(
        record.account_id,
        record.user_id,
        record.content,
        job.idempotency_key,
      )
      await finishJob(job.job_id, outcome.status, outcome.error ?? null, outcome.postId)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected publishing worker error.'
      await finishJob(job.job_id, 'uncertain', message.slice(0, 500))
    }
  }
  return jobs?.length ?? 0
}

async function finishJob(
  jobId: string,
  status: 'published' | 'failed' | 'uncertain',
  error: string | null,
  postId?: string,
) {
  const { error: rpcError } = await admin.rpc('finish_publication_job', {
    p_job_id: jobId,
    p_status: status,
    p_error: error,
    p_provider_post_id: postId ?? null,
  })
  if (rpcError) throw new Error('Could not finalize publication job: ' + rpcError.message)
}

export function toPublication(row: Record<string, unknown>) {
  const platform = row.platform === 'wordpress' ? 'blog' : row.platform
  const content = row.content && typeof row.content === 'object'
    ? row.content as Record<string, unknown>
    : {}
  const status = row.status === 'published'
    ? 'Published'
    : row.status === 'uncertain'
      ? 'Uncertain'
    : row.status === 'scheduled' || row.status === 'queued' || row.status === 'processing'
      ? 'Scheduled'
      : row.status === 'cancelled'
        ? 'Cancelled'
        : 'Failed'
  return {
    id: row.id,
    platform,
    title: row.title,
    status,
    date: row.published_at ?? row.created_at,
    accountId: row.account_id ?? '',
    version: content.version,
    linkedinLimit: content.linkedinLimit,
    scheduledFor: row.scheduled_for ?? undefined,
    error: row.error ?? undefined,
    engagement: 0,
    simulated: Boolean(row.simulated),
  }
}
