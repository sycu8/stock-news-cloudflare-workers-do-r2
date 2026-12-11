import assert from 'node:assert/strict';
import vm from 'node:vm';
import { calendarDates, calendarIcs, googleCalendarUrl, calendarDeviceScript } from '../.tmp-test/ui/calendar-export.js';
import { renderCalendarPage } from '../.tmp-test/ui/calendar.js';
const event = {type:'agm',title:'Họp cổ đông — tiếng Việt; A,B\\C\nEND:VEVENT',date:'2026-12-31',sourceName:'Nguồn thử nghiệm',sourceUrl:'https://example.com/a',confidence:'medium'};
assert.deepEqual(calendarDates(event.date),{start:'20261231',end:'20270101'});
assert.deepEqual(calendarDates('2028-02-29'),{start:'20280229',end:'20280301'});
for(const date of ['2026-02-29','2026-13-01','bad','2026-04-31']) {
  assert.equal(calendarDates(date),null);
  assert.equal(calendarIcs({...event,date}),null);
  assert.equal(googleCalendarUrl({...event,date}),null);
}
const ics = calendarIcs(event,new Date('2026-12-11T12:00:00Z'));
const unfolded = ics.replace(/\r\n /g,'');
assert.match(unfolded,/DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
assert.match(unfolded,/DTSTAMP:20261211T120000Z/);
assert.ok(unfolded.includes('SUMMARY:Họp cổ đông — tiếng Việt\\; A\\,B\\\\C\\nEND:VEVENT'));
assert.equal(unfolded.split('\r\nEND:VEVENT\r\n').length,2);
assert.match(unfolded,/Bản lưu một lần/);
for(const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line)<=75);
const uid = text => text.replace(/\r\n /g,'').match(/^UID:(.+)$/m)[1];
assert.equal(uid(ics),uid(calendarIcs(event)));
assert.notEqual(uid(ics),uid(calendarIcs({...event,date:'2027-01-01'})));
const google = new URL(googleCalendarUrl(event));
assert.equal(google.searchParams.get('dates'),'20261231/20270101');
assert.equal(google.searchParams.get('text'),event.title);
assert.equal(google.searchParams.get('ctz'),'Asia/Ho_Chi_Minh');
for(const theme of ['light','dark']) {
  const html = renderCalendarPage([event],event.date,theme);
  assert.match(html,/download="vietstock-2026-12-31-agm.ics"/);
  const encoded = html.match(/href="data:text\/calendar;charset=utf-8,([^"]+)"/)[1].replace(/&#039;/g,"'");
  assert.match(decodeURIComponent(encoded),/BEGIN:VCALENDAR/);
  assert.match(html,/Google Calendar/);
  assert.match(html,/min-height:44px/);
}
assert.ok(!renderCalendarPage([],event.date).includes('download='));
// Execute the actual device script with a small DOM stub.
for(const [ua,expected,apple] of [['Android','google',false],['iPhone','ics',true],['Macintosh','ics',true],['Windows NT','ics',false],['unknown','ics',false]]) {
  const nodes = {google:{classList:{add(){}}},ics:{classList:{add(){}},textContent:''}};
  let first;
  const group = {querySelector:selector=>selector.includes('Google')?nodes.google:nodes.ics,prepend:node=>{first=node;}};
  vm.runInNewContext(calendarDeviceScript.replace(/^<script>|<\/script>$/g,''),{navigator:{userAgent:ua},document:{querySelectorAll:()=>[group]}});
  assert.equal(first,nodes[expected]);
  assert.equal(nodes.ics.textContent.includes('Apple'),apple);
}
console.log('Calendar export passed: dates, UTF-8 folding, injection escaping, stable identity, Google links, device selection, themes and empty state.');
