//Whenever MongoDB data changes, delete the old Redis cache so the next GET request fetches fresh data from MongoDB and stores it in Redis again.
import { CACHE_KEYS, deleteCached } from './cache.js'

export async function invalidateMeetingHistory(token) { //when user updates their profile redis deletes data
    if (!token) return
    await deleteCached(CACHE_KEYS.meetingHistory(token))
}
