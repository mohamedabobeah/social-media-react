import { useRef, useState, type ChangeEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import { FaImage } from 'react-icons/fa6'
import { ImSpinner2 } from 'react-icons/im'
import api from '../../api/api'
import Modal from '../Modal/Modal'
import type { PostType } from '../../Types/Post.type'

export default function EditPostModal({
  post,
  open,
  onClose,
}: {
  post: PostType
  open: boolean
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const imgInput = useRef<HTMLInputElement>(null)

  const [text, setText] = useState(post.body ?? '')
  const [newFile, setNewFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState(post.image ?? '')

  const isEmpty = !text.trim() && !previewUrl

  const { mutate, isPending } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    FormData
  >({
    // PUT /posts/:postId  (multipart/form-data: body + optional image)
    mutationFn: (formData) => api.put(`/posts/${post._id}`, formData),
    onSuccess: (res) => {
      toast.success(res.data.message ?? 'Post updated')
      queryClient.invalidateQueries({ queryKey: ['getAllPosts'] })
      queryClient.invalidateQueries({ queryKey: ['getUserPosts'] })
      queryClient.invalidateQueries({ queryKey: ['getSinglePost', post._id] })
      onClose()
    },
    onError: (err) => {
      toast.error(err.response?.data?.message ?? 'Failed to update post')
    },
  })

  function prepareData() {
    const formData = new FormData()
    formData.append('body', text.trim())
    if (newFile) formData.append('image', newFile)
    return formData
  }

  function handleSave() {
    if (isEmpty) {
      toast.error('A post cannot be empty')
      return
    }
    mutate(prepareData())
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return
    setNewFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit Post" widthClass="max-w-lg">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="What's on your mind?"
        className="w-full resize-none rounded-lg bg-slate-100 p-3 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      {previewUrl && (
        <img className="my-4 max-h-72 w-full rounded-lg object-cover" src={previewUrl} alt="" />
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">
          <FaImage className="size-5" />
          Change photo
          <input
            ref={imgInput}
            type="file"
            accept="image/*"
            hidden
            onChange={handleImageChange}
          />
        </label>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-slate-100 px-5 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-200"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || isEmpty}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            {isPending ? <ImSpinner2 className="animate-spin" /> : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
