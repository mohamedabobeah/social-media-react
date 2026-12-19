



import { useContext, useEffect, useRef, useState } from 'react'

import { FaComment, FaShare, FaPen, FaTrashAlt } from 'react-icons/fa'
import { HiDotsVertical } from 'react-icons/hi'
import { ImSpinner6 } from 'react-icons/im'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import api from '../../api/api'
import type { PostType } from '../../Types/Post.type'
import type { CommentType } from '../../Types/Comment.type'
import Comment from '../Comment/Comment'
import Loader from '../Loader/Loader'
import CommentCreation from '../CommentCreation/CommentCreation'
import EditPostModal from '../EditPostModal/EditPostModal'
import { AuthContext } from '../../Context/AuthContext'
import { useModal } from '../../Context/ModalContext'
import LikeButton from '../LikeButton/LikeButton'
import BookmarkButton from '../BookmarkButton/BookmarkButton'

export default function Post({
  post,
  isPostDetails = false,
}: {
  post: PostType
  isPostDetails?: boolean
}) {
  const { body, image, user, createdAt, topComment, _id } = post
  const { name, photo, _id: userId } = user

  const { userId: loginUserId } = useContext(AuthContext)!
  const { confirm } = useModal()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [isOpen, setIsOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [shareBody, setShareBody] = useState('')

  const menuRef = useRef<HTMLDivElement>(null)

  // Close the 3-dots menu when clicking outside
  useEffect(() => {
    if (!isOpen) return

    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', onClickOutside)

    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [isOpen])

  // Comments
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['getPostComments', _id],
    queryFn: () => api.get(`/posts/${_id}/comments?page=1&limit=10`),
    enabled: isPostDetails,
  })

  const comments: CommentType[] = data?.data.data.comments ?? []

  // Delete post
  const { isPending, mutate } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>
  >({
    mutationFn: () => api.delete(`/posts/${_id}`),

    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['getAllPosts'] })
      queryClient.invalidateQueries({ queryKey: ['getUserPosts'] })

      toast.success(res.data.message ?? 'Post deleted')

      setIsOpen(false)

      if (isPostDetails) navigate('/')
    },

    onError: (err) => {
      toast.error(err.response?.data?.message ?? 'Failed to delete post')
    },
  })

  // Share post
  const {
    mutate: sharePost,
    isPending: isSharing,
  } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    string
  >({
    mutationFn: (shareText) =>
      api.post(`/posts/${_id}/share`, {
        body: shareText,
      }),

    onSuccess: (res) => {
      toast.success(res.data.message)

      setShareBody('')
      setIsShareOpen(false)

      queryClient.invalidateQueries({ queryKey: ['getAllPosts'] })
      queryClient.invalidateQueries({ queryKey: ['getUserPosts'] })
    },

    onError: (err) => {
  toast.error(
    err.response?.data?.message ?? 'Failed to share post'
  )
},
  })

  function handleShare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const trimmedBody = shareBody.trim()

    if (!trimmedBody) {
      toast.error('Please write something before sharing')
      return
    }

    sharePost(trimmedBody)
  }

  // Delete confirmation
  async function handleDeletePost() {
    setIsOpen(false)

    const ok = await confirm({
      title: 'Delete post?',
      message: 'This post and its comments will be permanently deleted.',
      confirmText: 'Delete',
      danger: true,
    })

    if (ok) mutate()
  }

  return (
    <div className="w-full max-w-150 mx-auto bg-slate-300 p-4 rounded-lg my-6">

      {/* Header */}
      <div className="flex justify-between gap-4 items-center">

        <div className="flex gap-4 items-center">

          {/* User Profile Link */}
          <Link
            to={`/profile/${userId}`}
            className="flex gap-4 items-center"
          >
            <img
              className="w-10 h-10 rounded-full border-2 border-white object-cover"
              src={photo}
              alt={name}
            />

            <p className="font-bold hover:text-blue-600 cursor-pointer">
              {name}
            </p>
          </Link>

          <p className="text-sm text-slate-500">
            {new Date(createdAt).toLocaleString()}
          </p>

        </div>

        {/* Edit and Delete Menu */}
        {loginUserId && loginUserId === userId && (
          <div className="relative" ref={menuRef}>

            {isPending ? (
              <ImSpinner6 className="animate-spin text-2xl" />
            ) : (
              <HiDotsVertical
                onClick={() => setIsOpen(!isOpen)}
                className="font-bold text-2xl cursor-pointer"
              />
            )}

            {isOpen && (
              <ul className="absolute end-0 top-9 z-10 flex w-36 flex-col gap-1 rounded-lg border-2 border-slate-400 bg-white p-1 shadow-2xl animate-pop-in">

                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false)
                      setIsEditOpen(true)
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md p-2 font-semibold hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    Edit <FaPen />
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={handleDeletePost}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md p-2 font-semibold text-red-500 hover:bg-red-50"
                  >
                    Delete <FaTrashAlt />
                  </button>
                </li>

              </ul>
            )}

          </div>
        )}

      </div>

      {/* Body */}
      <div className="p-4">

        <p className="mb-4">{body}</p>

        {/* Normal Post Image */}
        {!post.isShare && image && (
          <img
            className="w-full rounded-lg"
            src={image}
            alt=""
          />
        )}

        {/* Shared Original Post */}
        {post.isShare && post.sharedPost && (
          <div className="border border-slate-400 rounded-lg p-3 mt-3 bg-slate-100">

            <div className="flex items-center gap-3 mb-3">

              <img
                src={post.sharedPost.user.photo}
                alt={post.sharedPost.user.name}
                className="w-9 h-9 rounded-full object-cover"
              />

              <p className="font-bold">
                {post.sharedPost.user.name}
              </p>

            </div>

            <p className="mb-3">
              {post.sharedPost.body}
            </p>

            {post.sharedPost.image && (
              <img
                src={post.sharedPost.image}
                alt=""
                className="w-full rounded-lg"
              />
            )}

          </div>
        )}

      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 p-4 justify-between bg-slate-200 rounded-sm">

        <LikeButton post={post} />

        <Link to={`/postdetails/${_id}`}>
          <div className="font-bold cursor-pointer flex gap-2 items-center">
            Comments
            <FaComment />
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setIsShareOpen(!isShareOpen)}
          disabled={isSharing}
          className="font-bold cursor-pointer flex gap-2 items-center disabled:opacity-50"
        >
          Shares
          <FaShare />
        </button>

        <BookmarkButton postId={_id} />

      </div>

      {/* Share Form */}
      {isShareOpen && (
        <form
          onSubmit={handleShare}
          className="mt-4 p-4 bg-white rounded-lg"
        >

          <label
            htmlFor={`share-${_id}`}
            className="block font-bold mb-2"
          >
            Write something about this post
          </label>

          <textarea
            id={`share-${_id}`}
            value={shareBody}
            onChange={(e) => setShareBody(e.target.value)}
            placeholder="Share this post with your thoughts..."
            rows={3}
            disabled={isSharing}
            className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:border-blue-500 resize-none disabled:opacity-50"
          />

          <div className="flex justify-end gap-3 mt-3">

            <button
              type="button"
              onClick={() => {
                setIsShareOpen(false)
                setShareBody('')
              }}
              disabled={isSharing}
              className="px-4 py-2 rounded-lg bg-slate-200 font-semibold cursor-pointer hover:bg-slate-300 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSharing || !shareBody.trim()}
              className="px-5 py-2 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSharing ? (
                <>
                  <ImSpinner6 className="animate-spin" />
                  Sharing...
                </>
              ) : (
                <>
                  Share
                  <FaShare />
                </>
              )}
            </button>

          </div>

        </form>
      )}

      {/* Comments */}
      {!isPostDetails && topComment && (
        <Comment
          comment={topComment}
          postId={_id}
          postOwnerId={userId}
        />
      )}

      {isPostDetails && isLoading && <Loader />}

      {isPostDetails && isError && (
        <p className="text-red-600 font-bold">
          {(error as Error).message}
        </p>
      )}

      {isPostDetails &&
        comments.map((comment) => (
          <Comment
            key={comment._id}
            comment={comment}
            postId={_id}
            postOwnerId={userId}
          />
        ))}

      {/* Create Comment */}
      {isPostDetails && <CommentCreation postId={_id} />}

      {/* Edit Post Modal */}
      {isEditOpen && (
        <EditPostModal
          post={post}
          open={isEditOpen}
          onClose={() => setIsEditOpen(false)}
        />
      )}

    </div>
  )
}
