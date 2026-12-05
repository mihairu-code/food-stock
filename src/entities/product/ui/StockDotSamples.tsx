import type { StockState } from '../model/stockRules'
import { ProductStockIcon } from './ProductStockIcon'

/* Как продукт проходит путь: есть, положили в покупки, закончился. */
const SAMPLE_STATES: StockState[] = ['in', 'low', 'out']
const SAMPLE_ICON = '🥛'

/** Показывают, что изменит «Различать не только цветом». */
export function StockDotSamples() {
  return (
    <span className="stock-samples" aria-hidden="true">
      {SAMPLE_STATES.map((stock) => (
        <span key={stock} data-stock={stock}>
          <ProductStockIcon icon={SAMPLE_ICON} />
        </span>
      ))}
    </span>
  )
}
