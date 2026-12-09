import api from './api'
import type { UserType } from '../Types/ProfileUser.type'

/** Get logged-in user profile */
export async function getProfile(): Promise<UserType> {
  const res = await api.get('/users/profile-data')
  return res.data.data.user
}

/** Get another user's profile */
export async function getUserProfile(userId: string): Promise<UserType> {
  const res = await api.get(`/users/${userId}/profile`)
  return res.data.data.user
}