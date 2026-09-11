/**
 * Block 系统的类型出口。
 *
 * 唯一真源是 ./schema.ts 的 Zod 定义——这里只做再导出，
 * 不手写任何类型，避免「校验规则」与「TS 类型」两套定义漂移。
 * 之所以单独留一个文件，是为了给项目其他部分一个稳定的类型入口。
 */
export { BLOCK_TYPES } from './schema'
export type {
  Block,
  BlockType,
  HeadingData,
  TextData,
  ImageData,
  GalleryData,
  VideoData,
  ImageTextData,
  StoryboardData,
  CharacterDesignData,
  SceneDesignData,
  AiWorkflowData,
  BeforeAfterData,
  QuoteData,
  StatsData,
  DividerData,
} from './schema'