import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import { useForm, useWatch } from 'react-hook-form'
import toast from 'react-hot-toast'
import { FaCommentAlt } from 'react-icons/fa'
import { FaImage } from 'react-icons/fa6'
import { ImSpinner2 } from 'react-icons/im'
import api from '../../api/api'

type CommentFormValues = {
  content: string
  image: FileList
}

export default function CommentCreation({ postId }: { postId: string }) {
  const queryClient = useQueryClient()

  const { register, handleSubmit, reset, control } = useForm<CommentFormValues>({
    defaultValues: { content: '' },
  })

  const content = useWatch({ control, name: 'content' })
  const image = useWatch({ control, name: 'image' })
  const isEmpty = !content?.trim() && !image?.[0]

  const { isPending, mutate } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    FormData
  >({
    mutationFn: (formData) => api.post(`/posts/${postId}/comments`, formData),
    onSuccess: (res) => {
      toast.success(res.data.message ?? 'Comment added')
      queryClient.invalidateQueries({ queryKey: ['getPostComments', postId] })
      queryClient.invalidateQueries({ queryKey: ['getAllPosts'] })
      queryClient.invalidateQueries({ queryKey: ['getUserPosts'] })
      reset()
    },
    onError: (err) => {
      toast.error(err.response?.data?.message ?? 'Failed to add comment')
    },
  })

  function handleCreateComment(values: CommentFormValues) {
    const file = values.image?.[0]

    if (!values.content.trim() && !file) {
      toast.error('Write a comment or add a photo first')
      return
    }

    const formData = new FormData()
    if (values.content.trim()) formData.append('content', values.content.trim())
    if (file) formData.append('image', file)

    mutate(formData)
  }

  return (
    <div className="bg-white p-3 my-4 rounded-lg">
      <form className="max-w-md mx-auto" onSubmit={handleSubmit(handleCreateComment)}>
        <div className="relative">
          <input
            {...register('content')}
            type="text"
            className="block w-full p-3 pe-14 rounded-lg border border-slate-300 text-sm shadow-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            placeholder="Write a comment..."
          />
          <button
            type="submit"
            disabled={isPending || isEmpty}
            className="absolute cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed top-1/2 end-2.5 -translate-y-1/2 text-white bg-indigo-600 hover:bg-indigo-700 rounded text-xs px-3 py-1.5 focus:outline-none"
          >
            {isPending ? <ImSpinner2 className="animate-spin" /> : <FaCommentAlt />}
          </button>
        </div>

        <label className="my-2 p-2 bg-indigo-500 hover:bg-indigo-300 cursor-pointer flex items-center justify-center gap-2 text-white rounded">
          <FaImage className="size-5" />
          {image?.[0] ? image[0].name : 'Add photo'}
          <input type="file" accept="image/*" hidden {...register('image')} />
        </label>
      </form>
    </div>
  )
}
