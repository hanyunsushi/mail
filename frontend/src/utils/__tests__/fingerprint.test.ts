import { expect, it, vi } from 'vitest'
import { getFingerprint } from '../fingerprint'

const { load, get } = vi.hoisted(() => {
    const get = vi.fn().mockResolvedValue({ visitorId: 'sample-id' })
    return { get, load: vi.fn().mockResolvedValue({ get }) }
})
vi.mock('@fingerprintjs/fingerprintjs', () => ({ default: { load } }))
vi.mock('../../store', () => ({ useGlobalState: () => ({ browserFingerprint: { value: '' } }) }))

it('shares one local computation across startup requests and disables install monitoring', async () => {
    expect(await Promise.all([getFingerprint(), getFingerprint()])).toEqual(['sample-id', 'sample-id'])
    expect(await getFingerprint()).toBe('sample-id')
    expect(load).toHaveBeenCalledExactlyOnceWith({ monitoring: false })
    expect(get).toHaveBeenCalledOnce()
})
