import { useContext, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import { AiFillLike, AiOutlineLike } from 'react-icons/ai'
import api from '../../api/api'
import { AuthContext } from '../../Context/AuthContext'
import type { PostType } from '../../Types/Post.type'

const idOf = (x: string | { _id: string }) => (typeof x === 'string' ? x : x._id)

export default function LikeButton({ post }: { post: PostType }) {
  const { userId } = useContext(AuthContext)!
  const queryClient = useQueryClient()

  
  const serverLiked = Boolean(userId) && (post.likes ?? []).some((l) => idOf(l) === userId)
  const serverCount = post.likesCount ?? post.likes?.length ?? 0

  
  const [override, setOverride] = useState<boolean | null>(null)
  const liked = override ?? serverLiked
  const count = override === null || override === serverLiked
    ? serverCount
    : serverCount + (override ? 1 : -1)

  const { mutate } = useMutation<AxiosResponse, AxiosError<{ message?: string }>>({
    
    mutationFn: () => api.put(`/posts/${post._id}/like`),
    onMutate: () => setOverride(!liked),
    onError: (err) => {
      toast.error(err.response?.data?.message ?? 'Failed to update like')
    },
    onSettled: async () => {
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['getAllPosts'] }),
        queryClient.invalidateQueries({ queryKey: ['getUserPosts'] }),
        queryClient.invalidateQueries({ queryKey: ['getSinglePost', post._id] }),
      ])
      setOverride(null)
    },
  })

  return (
    <button
      type="button"
      onClick={() => mutate()}
      aria-pressed={liked}
      className={`flex cursor-pointer items-center gap-2 font-bold transition-all duration-300 active:scale-90 ${
        liked ? 'text-indigo-600' : 'text-slate-700 hover:text-indigo-600'
      }`}
    >
      {count > 0 && <span>{count}</span>}
      Like
      <span key={String(liked)} className="animate-pop-in">
        {liked ? <AiFillLike className="size-5" /> : <AiOutlineLike className="size-5" />}
      </span>
    </button>
  )
}