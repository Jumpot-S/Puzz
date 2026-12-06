// iOS Safari เก่า (ก่อน 15.4) ยังไม่มีเมธอดเหล่านี้
function def(proto: object, name: string, fn: unknown) {
  if (!(name in proto)) Object.defineProperty(proto, name, { value: fn, configurable: true, writable: true });
}
const at = function (this: ArrayLike<unknown>, i: number) {
  const n = Math.trunc(i) || 0;
  return this[n < 0 ? this.length + n : n];
};
def(Array.prototype, 'at', at);
def(String.prototype, 'at', at);
def(String.prototype, 'replaceAll', function (this: string, a: string | RegExp, b: string) {
  return typeof a === 'string' ? this.split(a).join(b) : this.replace(new RegExp(a.source, a.flags.includes('g') ? a.flags : a.flags + 'g'), b);
});
export {};
