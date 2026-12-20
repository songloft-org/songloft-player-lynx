import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, HttpClient, type Transport, type TransportRequest } from '../../../core/network/http-client.js'
import { duringAuthTransition } from '../../../store/app-session.js'
import { JSPluginApi } from '../api/jsplugin-api.js'

const downloadUrl = 'https://example.test/plugin.zip'
const makeApi = (transport: Transport) => new JSPluginApi(new HttpClient({
  getBaseUrl: () => 'https://server.test', transport,
}))
const reply = (status: number, body: unknown) => ({ status, headers: {}, body: JSON.stringify(body) })

afterEach(() => vi.useRealTimers())

test('recovers a lost submission and a lost progress response using one request ID', async () => {
  vi.useFakeTimers()
  const requests: TransportRequest[] = []
  const stages: string[] = []
  let jobId = ''
  let polls = 0
  const api = makeApi(async request => {
    requests.push(request)
    if (request.method === 'POST') {
      expect(request.url).toContain('/install-async')
      const body = JSON.parse(request.body!)
      expect(body).toMatchObject({ download_url: downloadUrl, source_url: 'https://example.test/registry.json' })
      if (!jobId) {
        jobId = body.request_id
        throw new TypeError('connection lost after submission')
      }
      expect(body.request_id).toBe(jobId)
      return reply(202, { job_id: jobId })
    }
    expect(request.url).toContain(`/progress?job_id=${jobId}`)
    polls++
    if (polls === 1) return reply(200, { state: 'downloading' })
    if (polls === 2) return reply(502, {})
    if (polls === 3) return reply(200, { state: 'installing' })
    if (polls === 4) return reply(200, { state: 'activating' })
    return reply(200, { state: 'done', status: 201, body: { success: 1 }, activation_error: 'Reload failed' })
  })

  const task = api.installFromRegistry({
    downloadUrl, sourceUrl: 'https://example.test/registry.json', onProgress: stage => stages.push(stage),
  })
  const check = expect(task).resolves.toMatchObject({ success: 1, activationError: 'Reload failed' })
  await vi.runAllTimersAsync()
  await check
  expect(stages).toEqual(['downloading', 'installing', 'activating'])
  expect(requests.map(r => r.method)).toEqual(['POST', 'POST', 'GET', 'GET', 'GET', 'GET', 'GET'])
})

test('returns the asynchronous conflict and keeps non-HTTP installation failures', async () => {
  for (const result of [
    { state: 'conflict', status: 409, message: 'Confirm overwrite' },
    { state: 'failed', status: 200, body: { failed: 1, results: [{ error: 'Bad package' }] } },
  ]) {
    const api = makeApi(async request => request.method === 'POST'
      ? reply(202, { job_id: JSON.parse(request.body!).request_id })
      : reply(200, result))
    const task = api.installFromRegistry({ downloadUrl })
    if (result.state === 'conflict') await expect(task).rejects.toMatchObject({ status: 409, message: 'Confirm overwrite' })
    else await expect(task).resolves.toMatchObject({ failed: 1, results: [{ error: 'Bad package' }] })
  }
})

test('never falls back when an accepted job is missing or submission was ambiguous', async () => {
  vi.useFakeTimers()
  for (const accepted of [true, false]) {
    let submissions = 0
    const api = makeApi(async request => {
      if (request.method === 'GET') return reply(404, { error: 'Job expired' })
      expect(request.url).toContain('/install-async')
      submissions++
      if (accepted) return reply(202, { job_id: JSON.parse(request.body!).request_id })
      if (submissions === 1) throw new TypeError('lost connection')
      return reply(404, { error: 'Server changed' })
    })
    const check = expect(api.installFromRegistry({ downloadUrl })).rejects.toBeInstanceOf(ApiError)
    await vi.runAllTimersAsync()
    await check
    expect(submissions).toBe(accepted ? 1 : 2)
  }
})

test('stops polling across an authentication session change', async () => {
  const requests: string[] = []
  const api = makeApi(async request => {
    requests.push(request.method)
    await duringAuthTransition(async () => {})
    return reply(202, { job_id: JSON.parse(request.body!).request_id })
  })
  await expect(api.installFromRegistry({ downloadUrl })).rejects.toMatchObject({ name: 'AbortError' })
  expect(requests).toEqual(['POST'])
})
