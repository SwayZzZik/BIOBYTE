export type CheckProps = {
  busy: boolean
  onCheck: (passed: boolean, code?: boolean) => Promise<void>
}
