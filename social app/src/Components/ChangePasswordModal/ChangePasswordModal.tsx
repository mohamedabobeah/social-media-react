import { useContext } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import type { AxiosError, AxiosResponse } from 'axios'
import { FaLock } from 'react-icons/fa'
import { RiLockPasswordFill } from 'react-icons/ri'
import { ImSpinner2 } from 'react-icons/im'
import api from '../../api/api'
import Modal from '../Modal/Modal'
import { useModal } from '../../Context/ModalContext'
import { AuthContext } from '../../Context/AuthContext'
import {
  ChangePasswordSchema,
  type ChangePasswordSchemaType,
} from '../../Schemas/auth.schema'

const inputClass =
  'w-full rounded-lg border-2 border-slate-200 bg-slate-50 px-4 py-3 text-base transition-all duration-300 focus:outline-none focus:border-indigo-600 focus:bg-white focus:shadow-md focus:shadow-indigo-200'
const labelClass = 'flex items-center gap-2 mb-1 font-bold text-indigo-600'
const errorClass = 'mt-1 text-sm font-bold text-red-500'

export default function ChangePasswordModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { setuserLogin } = useContext(AuthContext)!
  const { showMessage } = useModal()

  const { register, handleSubmit, reset, formState } = useForm<ChangePasswordSchemaType>({
    defaultValues: { password: '', newPassword: '', confirmNewPassword: '' },
    resolver: zodResolver(ChangePasswordSchema),
    mode: 'onChange',
  })

  const { errors, touchedFields } = formState

  const { mutate, isPending } = useMutation<
    AxiosResponse,
    AxiosError<{ message?: string }>,
    { password: string; newPassword: string }
  >({
    mutationFn: (body) => api.patch('/users/change-password', body),
    onSuccess: (res) => {
      // The API returns a refreshed token after the password changes
      const newToken = res.data?.data?.token
      if (newToken) {
        localStorage.setItem('userToken', newToken)
        setuserLogin(newToken)
      }

      reset()
      onClose()
      showMessage({
        type: 'success',
        title: 'Password changed',
        message: res.data?.message ?? 'Your password was changed successfully.',
      })
    },
    onError: (err) => {
      showMessage({
        type: 'error',
        message: err.response?.data?.message ?? 'Failed to change password',
      })
    },
  })

  function handleChangePassword(values: ChangePasswordSchemaType) {
    // The API only needs these two fields
    mutate({ password: values.password, newPassword: values.newPassword })
  }

  function handleClose() {
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="Change Password">
      <form onSubmit={handleSubmit(handleChangePassword)} className="flex flex-col gap-5">
        <div>
          <label htmlFor="password" className={labelClass}>
            <FaLock className="size-4" />
            Current Password
          </label>
          <input id="password" type="password" {...register('password')} className={inputClass} />
          {errors.password && touchedFields.password && (
            <p className={errorClass}>{errors.password.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="newPassword" className={labelClass}>
            <RiLockPasswordFill className="size-5" />
            New Password
          </label>
          <input id="newPassword" type="password" {...register('newPassword')} className={inputClass} />
          {errors.newPassword && touchedFields.newPassword && (
            <p className={errorClass}>{errors.newPassword.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmNewPassword" className={labelClass}>
            <RiLockPasswordFill className="size-5" />
            Confirm New Password
          </label>
          <input
            id="confirmNewPassword"
            type="password"
            {...register('confirmNewPassword')}
            className={inputClass}
          />
          {errors.confirmNewPassword && touchedFields.confirmNewPassword && (
            <p className={errorClass}>{errors.confirmNewPassword.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-indigo-600 px-4 py-3 font-bold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-900 disabled:hover:scale-100"
        >
          {isPending ? <ImSpinner2 className="animate-spin" /> : 'Change Password'}
        </button>
      </form>
    </Modal>
  )
}
