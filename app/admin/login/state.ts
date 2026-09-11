/**
 * 登录表单的状态类型与初始值。
 *
 * 刻意放在独立文件：'use server' 文件只允许导出 async 函数，
 * 导出一个普通对象会在运行时被 Next 拒绝（invalid-use-server-value）。
 */
export type LoginState = {
  error: string | null
}

export const INITIAL_LOGIN_STATE: LoginState = {
  error: null,
}