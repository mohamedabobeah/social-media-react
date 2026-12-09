
import type { CommentType } from './Comment.type'

export interface UserType {
  _id: string
  name: string
  photo: string
}

export interface SharedPostType {
  _id: string
  body: string
  image?: string
  user: UserType
}

export interface PostType {
  _id: string
  body?: string
  image?: string
  user: UserType
  createdAt: string
  topComment: CommentType | null
  likes?: Array<string | { _id: string }>
  likesCount?: number
  isShare?: boolean
  sharedPost?: SharedPostType | null
  sharesCount?: number
  commentsCount?: number
  bookmarked?: boolean
  privacy?: string
}
