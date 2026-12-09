import { useQuery } from '@tanstack/react-query'
import { FaBookmark, FaExclamationTriangle } from 'react-icons/fa'
import api from '../../api/api'
import Post from '../../Components/Post/Post'
import type { PostType } from '../../Types/Post.type'

async function getBookmarks(): Promise<PostType[]> {
  const res = await api.get('/users/bookmarks')
  console.log('bookmarks response:', res.data)

  const data = res.data.data
  const list = Array.isArray(data) ? data : (data?.bookmarks ?? data?.posts ?? [])

  
  return list.filter((item: unknown) => typeof item === 'object' && item !== null)
}

function PostSkeleton() {
  return (
    <div className="w-full max-w-150 mx-auto my-6 animate-pulse rounded-2xl bg-white p-4 shadow-md">
      <div className="flex items-center gap-4">
        <div className="size-10 rounded-full bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-1/3 rounded bg-slate-200" />
          <div className="h-3 w-1/4 rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-4 h-40 rounded-xl bg-slate-100" />
    </div>
  )
}

export default function Bookmarks() {

  const {
    data: posts = [],
    isLoading,
    isError,
    error,
  } = useQuery<PostType[], Error>({
    queryKey: ['getBookmarks'],
    queryFn: getBookmarks,
  })

  return (
    <>
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50" />

      <div className="mx-auto w-full max-w-150 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-rose-500 text-white shadow-lg">
            <FaBookmark className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-indigo-600">Saved Posts</h1>
            {!isLoading && !isError && (
              <p className="text-sm text-slate-500">{posts.length} saved</p>
            )}
          </div>
        </div>
      </div>

      {isLoading && (
        <>
          <PostSkeleton />
          <PostSkeleton />
        </>
      )}

      {isError && (
        <div className="mx-auto my-6 flex w-full max-w-150 items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 font-bold text-red-600">
          <FaExclamationTriangle className="size-5 shrink-0" />
          {error.message}
        </div>
      )}

      {!isLoading && !isError && posts.length === 0 && (
        <div className="mx-auto mt-8 flex w-full max-w-150 flex-col items-center gap-2 rounded-2xl bg-white p-10 text-slate-400 shadow-md">
          <FaBookmark className="size-12" />
          <p className="font-semibold">No saved posts yet</p>
          <p className="text-sm">Tap "Save" on any post to find it here later.</p>
        </div>
      )}

      {posts.map((post, index) => (
        <div
          key={post._id}
          className="animate-fade-up"
          style={{ animationDelay: `${Math.min(index, 6) * 80}ms` }}
        >
          <Post post={post} />
        </div>
      ))}
    </>
  )
}