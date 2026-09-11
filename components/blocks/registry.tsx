import type { Block } from '@/lib/blocks/types'
import {
  CharacterDesignBlock,
  ImageTextBlock,
  SceneDesignBlock,
  StoryboardBlock,
} from './DesignBlocks'
import {
  BeforeAfterBlock,
  GalleryBlock,
  ImageBlock,
  VideoBlock,
} from './MediaBlocks'
import { AiWorkflowBlock, StatsBlock } from './ProcessBlocks'
import { DividerBlock, HeadingBlock, QuoteBlock, TextBlock } from './TextBlocks'

/**
 * 前台模块渲染器。
 *
 * 与后台编辑器不同，这里不能用一个通用渲染器：分镜、角色设计、场景设计
 * 的版式差异是本质的（镜头条带 / 角色转面 / 场景氛围），
 * 统一渲染会让它们全部退化成「图片加文字」。
 *
 * 用 switch 而不是查表，是为了让 TypeScript 在每种模块里把 data 收窄到正确类型，
 * 将来新增模块类型时漏写分支会被类型检查发现。
 */
function renderBlock(block: Block) {
  switch (block.type) {
    case 'heading':
      return <HeadingBlock data={block.data} />
    case 'text':
      return <TextBlock data={block.data} />
    case 'image':
      return <ImageBlock data={block.data} />
    case 'gallery':
      return <GalleryBlock data={block.data} />
    case 'video':
      return <VideoBlock data={block.data} />
    case 'image_text':
      return <ImageTextBlock data={block.data} />
    case 'storyboard':
      return <StoryboardBlock data={block.data} />
    case 'character_design':
      return <CharacterDesignBlock data={block.data} />
    case 'scene_design':
      return <SceneDesignBlock data={block.data} />
    case 'ai_workflow':
      return <AiWorkflowBlock data={block.data} />
    case 'before_after':
      return <BeforeAfterBlock data={block.data} />
    case 'quote':
      return <QuoteBlock data={block.data} />
    case 'stats':
      return <StatsBlock data={block.data} />
    case 'divider':
      return <DividerBlock data={block.data} />
    default:
      return null
  }
}

export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  if (blocks.length === 0) return null

  return (
    <div className="flex flex-col gap-16 md:gap-24">
      {blocks.map((block) => (
        <div key={block.id}>{renderBlock(block)}</div>
      ))}
    </div>
  )
}