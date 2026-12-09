



import { useContext } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AuthContext } from '../../Context/AuthContext'
import api from '../../api/api'
import toast from 'react-hot-toast'
import axios from 'axios'

type Props = {
  targetUserId: string
  followers: string[]
}

interface FollowUser {
  followers: string[]
  followersCount: number
  [key: string]: unknown
}

interface MutationContext {
  previousUser: FollowUser | undefined
  wasFollowing: boolean
}

interface ApiResponse {
  message?: string
}

export default function FollowButton({
  targetUserId,
  followers,
}: Props) {
  const { userId } = useContext(AuthContext)!
  const queryClient = useQueryClient()

  const isFollowing = followers.includes(userId)

  const { mutate, isPending } = useMutation<
    { data: ApiResponse },
    unknown,
    void,
    MutationContext
  >({
    mutationFn: async () => {
      return await api.put(`/users/${targetUserId}/follow`)
    },

    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: ['getUserProfile', targetUserId],
      })

      const previousUser = queryClient.getQueryData<FollowUser>([
        'getUserProfile',
        targetUserId,
      ])

      const wasFollowing = isFollowing

      // Optimistic Update
      queryClient.setQueryData<FollowUser>(
        ['getUserProfile', targetUserId],
        (old) => {
          if (!old) return old

          return {
            ...old,
            followers: wasFollowing
              ? old.followers.filter((id) => id !== userId)
              : [...old.followers, userId],

            followersCount: wasFollowing
              ? Math.max(0, old.followersCount - 1)
              : old.followersCount + 1,
          }
        }
      )

      return { previousUser, wasFollowing }
    },

    onError: (error, _variables, context) => {
      if (context?.previousUser) {
        queryClient.setQueryData(
          ['getUserProfile', targetUserId],
          context.previousUser
        )
      }

      const message = axios.isAxiosError<ApiResponse>(error)
        ? error.response?.data?.message
        : undefined

      toast.error(message || 'Something went wrong. Please try again.')
    },

    onSuccess: (res, _variables, context) => {
      queryClient.invalidateQueries({
        queryKey: ['getUserProfile', targetUserId],
      })

      queryClient.invalidateQueries({
        queryKey: ['getProfile'],
      })

      toast.success(
        res.data.message ||
          (context.wasFollowing
            ? 'Unfollowed successfully'
            : 'Followed successfully')
      )
    },
  })

  if (!userId || userId === targetUserId) {
    return null
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => mutate()}
      className={`cursor-pointer rounded-lg px-5 py-2 font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        isFollowing
          ? 'bg-gray-500 hover:bg-gray-600'
          : 'bg-blue-600 hover:bg-blue-700'
      }`}
    >
      {isPending
        ? 'Loading...'
        : isFollowing
          ? 'Unfollow'
          : 'Follow'}
    </button>
  )
}
