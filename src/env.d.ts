declare module 'virtual:operations' {
  import type { OperationName } from '../shared/answers.ts';
  const ids: Record<OperationName, string>;
  export default ids;
}
