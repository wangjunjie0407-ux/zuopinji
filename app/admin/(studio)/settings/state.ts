/**
 * 修改密码表单的状态类型与初始值。
 * 同样必须与 'use server' 文件分离（见 ../login/state.ts 的说明）。
 */
export type ChangePasswordState = {
  error: string | null
  success: boolean
}

export const INITIAL_CHANGE_PASSWORD_STATE: ChangePasswordState = {
  error: null,
  success: false,
}