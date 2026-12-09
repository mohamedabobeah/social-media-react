import { useRef, useState, type ChangeEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import { FaUserCircle, FaPaperPlane } from 'react-icons/fa'
import { FaImage } from 'react-icons/fa6'
import { IoMdCloseCircle } from 'react-icons/io'
import { ImSpinner11 } from 'react-icons/im'
import toast from 'react-hot-toast'
import api from '../../api/api'
import { getProfile } from '../../api/profile'
import type { UserType } from '../../Types/ProfileUser.type'

/**
 * Shared "create post" box. Used in BOTH the Home page and the Profile page.
 * After a post is created, every list that shows posts is refreshed.
 */
export default function PostCreation() {
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const imgInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  // Same key as Navbar / Profile, so no extra request is made
  const { data: user } = useQuery<UserType, Error>({
    queryKey: ['getProfile'],
    queryFn: getProfile,
  })

  // Validation: the button is disabled while there is nothing to post
  const isEmpty = !text.trim() && !file

  function clearForm() {
    setText('')
    setFile(null)
    setPreviewUrl('')
    if (imgInput.current) imgInput.current.value = ''
  }

  const { isPending, mutate } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    FormData
  >({
    mutationFn: (formData) => api.post('/posts', formData),
    onSuccess: (res) => {
      toast.success(res.data.message ?? 'Post created')
      queryClient.invalidateQueries({ queryKey: ['getAllPosts'] })
      queryClient.invalidateQueries({ queryKey: ['getUserPosts'] })
      clearForm()
    },
    onError: (err) => {
      toast.error(err.response?.data?.message ?? 'Failed to create post')
    },
  })

  function handleCreatePost() {
    if (isEmpty) {
      toast.error('Write something or add a photo first')
      return
    }

    const formData = new FormData()
    if (text.trim()) formData.append('body', text.trim())
    if (file) formData.append('image', file)

    mutate(formData)
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  function removeImage() {
    setFile(null)
    setPreviewUrl('')
    if (imgInput.current) imgInput.current.value = ''
  }

  return (
    <div className="w-full max-w-150 mx-auto bg-white rounded-2xl shadow-md p-4 my-6">
      {/* Top: avatar + text input */}
      <div className="flex gap-3 items-start">
        {user?.photo ? (
          <img
            src={user.photo}
            alt={user.name}
            className="size-10 shrink-0 rounded-full border-2 border-indigo-600 object-cover"
          />
        ) : (
          <FaUserCircle className="size-10 text-slate-400 shrink-0" />
        )}

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="What's on your mind?"
          className="w-full resize-none rounded-lg bg-slate-100 p-3 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Image preview */}
      {previewUrl && (
        <div className="relative">
          <img className="my-4 w-full rounded-lg" src={previewUrl} alt="" />
          <IoMdCloseCircle
            onClick={removeImage}
            className="absolute top-2.5 end-2.5 size-8 cursor-pointer text-white drop-shadow"
          />
        </div>
      )}

      <hr className="my-4 border-slate-200" />

      {/* Bottom: image input + post button */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition">
          <FaImage className="size-5" />
          Photo
          <input
            ref={imgInput}
            type="file"
            accept="image/*"
            hidden
            onChange={handleImageChange}
          />
        </label>

        <button
          type="button"
          disabled={isPending || isEmpty}
          onClick={handleCreatePost}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {isPending ? (
            <ImSpinner11 className="animate-spin" />
          ) : (
            <>
              Post
              <FaPaperPlane />
            </>
          )}
        </button>
      </div>
    </div>
  )
}
