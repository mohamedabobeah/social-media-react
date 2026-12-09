import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import { FaBookmark, FaRegBookmark } from 'react-icons/fa'
import api from '../../api/api'
import { getProfile } from '../../api/profile'
import type { UserType } from '../../Types/ProfileUser.type'

const idOf = (x: string | { _id: string }) => (typeof x === 'string' ? x : x._id)

export default function BookmarkButton({ postId }: { postId: string }) {
  const queryClient = useQueryClient()


  const { data: user } = useQuery<UserType, Error>({
    queryKey: ['getProfile'],
    queryFn: getProfile,
  })

  const serverSaved = (user?.bookmarks ?? []).some((b) => idOf(b) === postId)

  const [override, setOverride] = useState<boolean | null>(null)
  const saved = override ?? serverSaved

  const { mutate } = useMutation<AxiosResponse, AxiosError<{ message?: string }>>({
    
    mutationFn: () => api.put(`/posts/${postId}/bookmark`),
    onMutate: () => setOverride(!saved),
    onSuccess: (res) => {
      toast.success(res.data.message ?? (!saved ? 'Saved' : 'Removed from saved'))
    },
    onError: (err) => {
      toast.error(err.response?.data?.message ?? 'Failed to update bookmark')
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['getProfile'] }),
        queryClient.invalidateQueries({ queryKey: ['getBookmarks'] }),
      ])
      setOverride(null)
    },
  })

  return (
    <button
      type="button"
      onClick={() => mutate()}
      aria-pressed={saved}
      aria-label={saved ? 'Remove bookmark' : 'Save post'}
      className={`flex cursor-pointer items-center gap-2 font-bold transition-all duration-300 active:scale-90 ${
        saved ? 'text-indigo-600' : 'text-slate-700 hover:text-indigo-600'
      }`}
    >
      {saved ? 'Saved' : 'Save'}
      <span key={String(saved)} className="animate-pop-in">
        {saved ? <FaBookmark /> : <FaRegBookmark />}
      </span>
    </button>
  )
}