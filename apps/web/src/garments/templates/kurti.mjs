import { waistPocket, singlePiece } from './presets.mjs'

export const kurti = {
  id: 'kurti',
  name: 'Classic Kurti',
  family: 'Indian',
  fit: 'Straight fit',
  shells: singlePiece([
    [-1.36,.63,.28], [-1.12,.61,.29], [-.65,.57,.30],
    [-.26,.51,.29], [.12,.54,.325], [.47,.61,.345],
    [.72,.60,.30], [.86,.46,.25], [.95,.25,.19],
    [.98,.205,.165],
  ]),
  sleeve: { span: .88, width: .228 },
  pocket: waistPocket(-.28),
  closure: { count: 5, bottomY: .12, metallicPiping: true },
  defaults: {
    color: '#31584c', collar: 'Stand collar', sleeve: 'Three-quarter', edge: 'Gold piping',
    pocket: 'Welt', motif: 'Botanical', placement: 'Placket', fabric: 'Raw silk', collection: 'heritage'
  }
}
