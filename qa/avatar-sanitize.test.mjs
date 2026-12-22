// اختبار قاعدة قبول صور المشاركين المستخرجة حرفياً من js/engine.js
// ماشي نسخة معاودة: كنقرا الدالة بين BJ-AVATAR-SANITIZE-START/END وكنشغلها.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../js/engine.js', import.meta.url), 'utf8');
const a = src.indexOf('/* BJ-AVATAR-SANITIZE-START */');
const b = src.indexOf('/* BJ-AVATAR-SANITIZE-END */');
assert.ok(a >= 0 && b > a, 'markers missing in engine.js');
const fnText = src.slice(a, b);
const sanitizeAvatarUrl = new Function(fnText + '\nreturn sanitizeAvatarUrl;')();

let n = 0;
function allow(u, label) { n++; assert.equal(sanitizeAvatarUrl(u), typeof u === 'string' ? u.trim() : u, 'should ALLOW: ' + label); }
function deny(u, label) { n++; assert.equal(sanitizeAvatarUrl(u), null, 'should REJECT: ' + label); }

allow('https://abc.supabase.co/storage/v1/object/public/avatars/u1/a.jpg', 'supabase https');
allow('https://lh3.googleusercontent.com/a/ACg8ocL7DTNR_wh6NYckSKmk2=s96-c', 'googleusercontent https');
allow('assets/avatars-demo/person1.jpg', 'same-origin assets relative');
allow('./assets/x.png', 'dot-slash assets relative');
allow('data:image/png;base64,iVBORw0KGgo=', 'small valid png data');

deny('http://abc.supabase.co/a.jpg', 'http not https');
deny('javascript:alert(1)', 'javascript scheme');
deny('data:text/html;base64,PHNjcmlwdD4=', 'data text/html');
deny('data:image/svg+xml;base64,PHN2Zz4=', 'data svg');
deny('https://evil.example/avatar.jpg', 'arbitrary external host');
deny('https://user:pass@abc.supabase.co/a.jpg', 'url credentials');
deny('//evil.example/a.jpg', 'protocol-relative');
deny('assets/../secret.jpg', 'dot-dot traversal');
deny('assets/a.jpg" onerror="alert(1)', 'quote/space injection');
deny('https://abc.supabase.co/a b.jpg', 'internal space');
deny('', 'empty');
deny(null, 'null');
deny(undefined, 'undefined');
deny(42, 'number');
deny('data:image/png;base64,' + 'A'.repeat(48000), 'oversized data');
deny('https://abc.supabase.co/' + 'a'.repeat(2100), 'oversized https');
deny('ftp://abc.supabase.co/a.jpg', 'ftp scheme');
deny('data:image/png;base64,AAA', 'base64 bad length');
deny('/assets/x.jpg', 'leading slash');
deny('https://supabase.co.evil.example/a.jpg', 'lookalike host suffix');

console.log('PASS avatar-sanitize: ' + n + ' assertions');
