import assert from 'node:assert/strict';
import {renderMarketBoard,marketGroups} from '../.tmp-test/ui/market-board.js';
assert.deepEqual(marketGroups.map(g=>g.id),['vietnam','us','gold','oil']);
for(const mode of ['light','dark']){
 const html=renderMarketBoard(mode,{fetchedAt:'2026-12-11T07:00:00Z',vnindex1W:[{symbol:'VNINDEX',time:2,closePrice:1234.56},{symbol:'VNINDEX',time:3,closePrice:NaN},{symbol:'OTHER',time:9,closePrice:8888},{symbol:'VNINDEX',time:1,closePrice:1200}]},{fetchedAt:'invalid',rows:[{brand:'<script>bad</script>',buy:'--',sell:'--'}],updatedAtLabel:null});
 assert.match(html,/1\.234,56/);assert.ok(!html.includes('8.888'));assert.ok(!html.includes('<script>bad'));
 for(const s of ['NASDAQ:AAPL','NASDAQ:MSFT','TVC:GOLD','TVC:USOIL','TVC:UKOIL'])assert.ok(html.includes(s));
 assert.ok(html.includes('&quot;colorTheme&quot;:&quot;'+mode));assert.match(html,/CFD/);assert.match(html,/Có thể trễ/);assert.match(html,/by TradingView/);
 assert.equal((html.match(/data-market-config="/g)||[]).length,3);
}
assert.match(renderMarketBoard('light'),/Chưa có dữ liệu/);
assert.ok(!renderMarketBoard('light').includes('>0,00<'));
console.log('market board tests passed: four groups, instruments, units, attribution, null data, valid index selection, themes and escaping');
