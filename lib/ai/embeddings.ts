import { embed } from 'ai'
import { MODELS } from './gateway'

export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({ model: MODELS.embedding, value: text })
  return embedding
}
