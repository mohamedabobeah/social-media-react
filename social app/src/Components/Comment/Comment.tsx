

import { useContext, useEffect, useRef, useState } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import { FaPen, FaTrashAlt, FaHeart } from 'react-icons/fa'
import { HiDotsVertical } from 'react-icons/hi'
import { ImSpinner2 } from 'react-icons/im'
import api from '../../api/api'
import { AuthContext } from '../../Context/AuthContext'
import { useModal } from '../../Context/ModalContext'
import type { CommentType } from '../../Types/Comment.type'

type Props = {
  comment: CommentType
  postId: string
  postOwnerId: string
}

interface RepliesResponse {
  message?: string
  data?: {
    replies?: CommentType[]
  }
}

interface LikeMutationContext {
  previousLikes: string[]
}

export default function Comment({
  comment,
  postId,
  postOwnerId,
}: Props) {
  const { userId: loginUserId } = useContext(AuthContext)!
  const { confirm } = useModal()
  const queryClient = useQueryClient()

  const [menuOpen, setMenuOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(comment.content ?? '')

  const [showReplies, setShowReplies] = useState(false)
  const [replyText, setReplyText] = useState('')

  // Local likes state
  const [likes, setLikes] = useState<string[]>(
    comment.likes ?? []
  )

  const menuRef = useRef<HTMLDivElement>(null)

  // Sync likes when comment data changes
  useEffect(() => {
    setLikes(comment.likes ?? [])
  }, [comment.likes])

  const isLiked = Boolean(
    loginUserId && likes.includes(loginUserId)
  )

  // Permissions
  const isCommentOwner =
    Boolean(loginUserId) &&
    loginUserId === comment.commentCreator._id

  const isPostOwner =
    Boolean(loginUserId) &&
    loginUserId === postOwnerId

  const canEdit = isCommentOwner
  const canDelete = isCommentOwner || isPostOwner

  // Close menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return

    function onClickOutside(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', onClickOutside)

    return () =>
      document.removeEventListener('mousedown', onClickOutside)
  }, [menuOpen])

  function refreshLists() {
    queryClient.invalidateQueries({
      queryKey: ['getPostComments', postId],
    })

    queryClient.invalidateQueries({
      queryKey: ['getCommentReplies', postId],
    })

    queryClient.invalidateQueries({
      queryKey: ['getAllPosts'],
    })

    queryClient.invalidateQueries({
      queryKey: ['getUserPosts'],
    })
  }

  // Like / Unlike comment
  const {
    mutate: toggleCommentLike,
    isPending: isLiking,
  } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    boolean,
    LikeMutationContext
  >({
    mutationFn: () =>
      api.put(
        `/posts/${postId}/comments/${comment._id}/like`
      ),

    onMutate: (shouldLike) => {
      const previousLikes = likes

      setLikes((currentLikes) => {
        if (shouldLike) {
          return loginUserId
            ? [...currentLikes, loginUserId]
            : currentLikes
        }

        return currentLikes.filter(
          (id) => id !== loginUserId
        )
      })

      return { previousLikes }
    },

    onSuccess: (res) => {
      toast.success(res.data.message)
      refreshLists()
    },

    onError: (err, _shouldLike, context) => {
      if (context) {
        setLikes(context.previousLikes)
      }
toast.error(
  err.response?.data?.message ?? 'Something went wrong. Please try again.'
)
    },
  })

  // Get comment replies
  const {
    data: replies = [],
    isLoading: isLoadingReplies,
    isError: isRepliesError,
  } = useQuery<CommentType[]>({
    queryKey: ['getCommentReplies', postId, comment._id],

    queryFn: async () => {
      const res = await api.get<RepliesResponse>(
        `/posts/${postId}/comments/${comment._id}/replies?page=1&limit=10`
      )

      return res.data.data?.replies ?? []
    },

    enabled: showReplies,
  })

  // Create reply
  const {
    mutate: createReply,
    isPending: isCreatingReply,
  } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    string
  >({
    mutationFn: (content) => {
      const formData = new FormData()
      formData.append('content', content)

      return api.post(
        `/posts/${postId}/comments/${comment._id}/replies`,
        formData
      )
    },

    onSuccess: (res) => {
      toast.success(res.data.message)

      setReplyText('')
      setShowReplies(true)

      queryClient.invalidateQueries({
        queryKey: ['getCommentReplies', postId, comment._id],
      })

      refreshLists()
    },

    onError: (err) => {
      toast.error(
  err.response?.data?.message ?? 'Something went wrong. Please try again.'
)
    },
  })

  // Update comment
  const {
    mutate: updateComment,
    isPending: isUpdating,
  } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    string
  >({
    mutationFn: (content) => {
      const formData = new FormData()
      formData.append('content', content)

      return api.put(
        `/posts/${postId}/comments/${comment._id}`,
        formData
      )
    },

    onSuccess: (res) => {
      toast.success(res.data.message)
      refreshLists()
      setIsEditing(false)
    },

    onError: (err) => {
      toast.error(
  err.response?.data?.message ?? 'Something went wrong. Please try again.'
)
    },
  })

  // Delete comment
  const {
    mutate: deleteComment,
    isPending: isDeleting,
  } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>
  >({
    mutationFn: () =>
      api.delete(
        `/posts/${postId}/comments/${comment._id}`
      ),

    onSuccess: (res) => {
      toast.success(res.data.message)
      refreshLists()
    },

    onError: (err) => {
     toast.error(
  err.response?.data?.message ?? 'Something went wrong. Please try again.'
)
    },
  })

  async function handleDelete() {
    setMenuOpen(false)

    const ok = await confirm({
      title: 'Delete comment?',
      message: 'This comment will be permanently deleted.',
      confirmText: 'Delete',
      danger: true,
    })

    if (ok) deleteComment()
  }

  function handleSaveEdit() {
    if (!editText.trim()) {
      toast.error('A comment cannot be empty')
      return
    }

    updateComment(editText.trim())
  }

  function handleCancelEdit() {
    setEditText(comment.content ?? '')
    setIsEditing(false)
  }

  function handleCreateReply() {
    if (!replyText.trim()) {
      toast.error('Reply cannot be empty')
      return
    }

    createReply(replyText.trim())
  }

  return (
    <div className="my-3 rounded-lg bg-slate-100 p-4">
      {/* Comment Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            className="h-10 w-10 rounded-full border-2 border-white object-cover"
            src={comment.commentCreator.photo}
            alt={comment.commentCreator.name}
          />

          <div>
            <p className="font-bold">
              {comment.commentCreator.name}
            </p>

            <p className="text-sm text-slate-500">
              {new Date(comment.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        {(canEdit || canDelete) && (
          <div className="relative" ref={menuRef}>
            {isDeleting ? (
              <ImSpinner2 className="animate-spin text-slate-500" />
            ) : (
              <HiDotsVertical
                onClick={() =>
                  setMenuOpen((prev) => !prev)
                }
                className="cursor-pointer text-xl text-slate-600 hover:text-indigo-600"
              />
            )}

            {menuOpen && (
              <ul className="absolute end-0 top-7 z-10 flex w-32 flex-col gap-1 rounded-lg border-2 border-slate-300 bg-white p-1 shadow-2xl animate-pop-in">
                {canEdit && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(true)
                        setMenuOpen(false)
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-md p-2 text-sm font-semibold hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      Edit <FaPen />
                    </button>
                  </li>
                )}

                {canDelete && (
                  <li>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex w-full cursor-pointer items-center justify-between rounded-md p-2 text-sm font-semibold text-red-500 hover:bg-red-50"
                    >
                      Delete <FaTrashAlt />
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Edit Comment */}
      {isEditing ? (
        <div className="mt-3">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            rows={2}
            className="w-full resize-none rounded-lg border-2 border-slate-200 bg-white p-3 text-sm focus:border-indigo-600 focus:outline-none"
          />

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelEdit}
              className="cursor-pointer rounded-full bg-slate-200 px-4 py-1.5 text-sm font-bold text-slate-600 hover:bg-slate-300"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={isUpdating || !editText.trim()}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isUpdating ? (
                <ImSpinner2 className="animate-spin" />
              ) : (
                'Save'
              )}
            </button>
          </div>
        </div>
      ) : (
        <p className="px-4 pt-2">{comment.content}</p>
      )}

      {/* Comment Image */}
      {comment.image && (
        <img
          className="mt-2 w-full rounded-lg"
          src={comment.image}
          alt="Comment attachment"
        />
      )}

      {/* Like and Reply Buttons */}
      <div className="mt-3 flex items-center gap-5 px-4">
        <button
          type="button"
          disabled={isLiking || !loginUserId}
          onClick={() => toggleCommentLike(!isLiked)}
          className={`flex cursor-pointer items-center gap-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
            isLiked
              ? 'text-red-500'
              : 'text-slate-500 hover:text-red-500'
          }`}
        >
          {isLiking ? (
            <ImSpinner2 className="animate-spin" />
          ) : (
            <FaHeart />
          )}

          {isLiked ? 'Unlike' : 'Like'}

          <span>({likes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setShowReplies((prev) => !prev)}
          className="cursor-pointer text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          {showReplies ? 'Hide Replies' : 'Reply'}
        </button>

        {replies.length > 0 && (
          <span className="text-sm text-slate-500">
            {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
          </span>
        )}
      </div>

      {/* Create Reply */}
      {showReplies && (
        <div className="mt-3 px-4">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={2}
            placeholder="Write a reply..."
            className="w-full resize-none rounded-lg border-2 border-slate-200 bg-white p-3 text-sm focus:border-indigo-600 focus:outline-none"
          />

          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={handleCreateReply}
              disabled={isCreatingReply || !replyText.trim()}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isCreatingReply ? (
                <ImSpinner2 className="animate-spin" />
              ) : (
                'Send Reply'
              )}
            </button>
          </div>

          {/* Replies List */}
          <div className="mt-4 border-s-2 border-slate-300 ps-4">
            {isLoadingReplies && (
              <div className="flex justify-center py-3">
                <ImSpinner2 className="animate-spin text-xl text-indigo-600" />
              </div>
            )}

            {isRepliesError && (
              <p className="py-2 text-sm text-red-500">
                Failed to load replies. Please try again.
              </p>
            )}

            {!isLoadingReplies &&
              !isRepliesError &&
              replies.length === 0 && (
                <p className="py-2 text-sm text-slate-500">
                  No replies yet.
                </p>
              )}

            {replies.map((reply) => (
              <div
                key={reply._id}
                className="mb-3 rounded-lg bg-white p-3"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={reply.commentCreator.photo}
                    alt={reply.commentCreator.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />

                  <div>
                    <p className="text-sm font-bold">
                      {reply.commentCreator.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {new Date(reply.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <p className="mt-2 text-sm">
                  {reply.content}
                </p>

                {reply.image && (
                  <img
                    src={reply.image}
                    alt="Reply attachment"
                    className="mt-2 w-full rounded-lg"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
