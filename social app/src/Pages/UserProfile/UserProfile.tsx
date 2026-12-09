


import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/api'
import { getUserProfile } from '../../api/profile'
import type { PostType } from '../../Types/Post.type'
import FollowButton from '../../Components/FollowButton/FollowButton'
import Post from '../../Components/Post/Post'
import Loader from '../../Components/Loader/Loader'

export default function UserProfile() {
  const { userId } = useParams()

  // Get user profile
  const {
    data: user,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['getUserProfile', userId],
    queryFn: () => getUserProfile(userId!),
    enabled: Boolean(userId),
  })

  // Get user's posts
  const {
    data: posts = [],
    isLoading: postsLoading,
    isError: postsError,
  } = useQuery<PostType[]>({
    queryKey: ['getUserPosts', userId],
    queryFn: async () => {
      const res = await api.get(`/users/${userId}/posts`)
      return res.data.data.posts
    },
    enabled: Boolean(userId),
  })

  if (isLoading) {
    return <Loader />
  }

  if (isError || !user) {
    return (
      <p className="py-10 text-center text-red-500">
        Something went wrong!
      </p>
    )
  }

  return (
    <section className="container mx-auto px-4 py-8">

      {/* Cover */}
      <div className="h-48 overflow-hidden rounded-xl bg-gray-200">
        {user.cover && (
          <img
            src={user.cover}
            alt="Cover"
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* Profile Info */}
      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          <img
            src={user.photo}
            alt={user.name}
            className="size-24 rounded-full border-4 border-white object-cover"
          />

          <div>
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="text-gray-500">@{user.username}</p>
          </div>
        </div>

        <FollowButton
          targetUserId={user._id}
          followers={user.followers}
        />
      </div>

      {/* Statistics */}
      <div className="mt-8 flex justify-center gap-10 rounded-xl bg-gray-100 p-5">
        <div className="text-center">
          <p className="text-xl font-bold">{user.followersCount}</p>
          <p className="text-gray-500">Followers</p>
        </div>

        <div className="text-center">
          <p className="text-xl font-bold">{user.followingCount}</p>
          <p className="text-gray-500">Following</p>
        </div>

        <div className="text-center">
          <p className="text-xl font-bold">{user.bookmarksCount}</p>
          <p className="text-gray-500">Bookmarks</p>
        </div>
      </div>

      {/* User Posts */}
      <div className="mt-10">
        <h2 className="mb-5 text-2xl font-bold">Posts</h2>

        {postsLoading && <Loader />}

        {postsError && (
          <p className="py-5 text-center text-red-500">
            Failed to load posts.
          </p>
        )}

        {!postsLoading && !postsError && posts.length === 0 && (
          <p className="py-5 text-center text-gray-500">
            No posts yet.
          </p>
        )}

        {!postsLoading && !postsError && posts.map((post) => (
          <Post key={post._id} post={post} />
        ))}
      </div>

    </section>
  )
}
