import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Link2, Plus, Search, Trash2 } from 'lucide-react';
import { productService, type Product } from '../../services/product.service';
import { getImageUrl } from '../../utils/image';
import type { BlogBlock } from './blogContent';

const emptyBlock = (type: BlogBlock['type']): BlogBlock => {
  switch (type) {
    case 'legacyHtml': return { type, html: '' };
    case 'paragraph': case 'quote': return { type, text: '' };
    case 'heading': return { type, level: 2, text: '' };
    case 'list': return { type, ordered: false, items: [''] };
    case 'table': return { type, rows: [['عنوان', 'عنوان'], ['', '']] };
    case 'product': return { type, productId: '' };
    case 'faq': return { type, title: 'سوالات متداول', items: [{ question: '', answer: '' }] };
  }
};

const labels: Record<BlogBlock['type'], string> = {
  legacyHtml: 'محتوای قدیمی',
  paragraph: 'متن', heading: 'تیتر', list: 'فهرست', quote: 'نقل‌قول',
  table: 'جدول', product: 'کارت خرید محصول', faq: 'سوالات متداول',
};

function previewInline(value: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let cursor = 0;
  for (const match of value.matchAll(pattern)) {
    const at = match.index ?? 0;
    if (at > cursor) nodes.push(value.slice(cursor, at));
    if (match[2] !== undefined) {
      const href = match[3].startsWith('product:') ? `https://d-style.ir/fa/product/${match[3].slice(8)}` : match[3];
      nodes.push(/^https?:\/\//.test(href) ? <a key={at} href={href} target="_blank" rel="noreferrer" className="font-semibold text-emerald-800 underline">{previewInline(match[2])}</a> : match[2]);
    } else if (match[4] !== undefined) nodes.push(<strong key={at}>{match[4]}</strong>);
    else nodes.push(<em key={at}>{match[5]}</em>);
    cursor = at + match[0].length;
  }
  if (cursor < value.length) nodes.push(value.slice(cursor));
  return nodes;
}

function InlineText({ value, onChange, onProductLink, rows = 3 }: {
  value: string; onChange: (value: string) => void;
  onProductLink: (insert: (id: string, title: string) => void) => void;
  rows?: number;
}) {
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const insert = (text: string) => {
    onChange(value.slice(0, selection.start) + text + value.slice(selection.end));
  };
  const wrap = (before: string, after = before) => {
    const selected = value.slice(selection.start, selection.end) || 'متن لینک';
    insert(before + selected + after);
  };
  return <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
    <div className="flex flex-wrap gap-1 border-b border-stone-100 bg-stone-50 p-1.5 text-xs">
      <button type="button" onClick={() => wrap('**')} className="rounded px-2 py-1 hover:bg-stone-200" title="پررنگ">B</button>
      <button type="button" onClick={() => wrap('*')} className="rounded px-2 py-1 italic hover:bg-stone-200" title="مورب">I</button>
      <button type="button" onClick={() => {
        const href = window.prompt('نشانی لینک را وارد کنید (https://...)');
        if (href && /^https?:\/\//i.test(href)) wrap('[', `](${href})`);
      }} className="rounded px-2 py-1 hover:bg-stone-200" title="لینک وب"><Link2 size={14} /></button>
      <button type="button" onClick={() => onProductLink((id, title) => insert(`[${value.slice(selection.start, selection.end) || title}](product:${id})`))} className="rounded px-2 py-1 hover:bg-stone-200">لینک محصول</button>
    </div>
    <textarea dir="rtl" value={value} rows={rows} onChange={e => onChange(e.target.value)}
      onSelect={e => setSelection({ start: e.currentTarget.selectionStart, end: e.currentTarget.selectionEnd })}
      className="w-full resize-y bg-transparent p-3 text-sm leading-7 outline-none" placeholder="متن را بنویسید؛ متن انتخاب‌شده را می‌توانید لینک کنید." />
  </div>;
}

export default function BlogBuilder({ blocks, onChange }: { blocks: BlogBlock[]; onChange: (blocks: BlogBlock[]) => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Record<string, Product>>({});
  const [query, setQuery] = useState('');
  const [picker, setPicker] = useState<((id: string, title: string) => void) | null>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!picker) return;
    let active = true;
    const timer = setTimeout(() => productService.getAll({ search: query, limit: 30 }).then(result => {
      if (active) setProducts(result.data);
    }).catch(() => { if (active) setProducts([]); }), 250);
    return () => { active = false; clearTimeout(timer); };
  }, [picker, query]);

  useEffect(() => {
    const ids = blocks.filter((block): block is Extract<BlogBlock, { type: 'product' }> => block.type === 'product').map(block => block.productId).filter(Boolean);
    ids.forEach(id => {
      if (selectedProducts[id]) return;
      productService.getById(id).then(value => setSelectedProducts(previous => ({ ...previous, [id]: value }))).catch(() => {});
    });
  }, [blocks, selectedProducts]);

  const update = (index: number, block: BlogBlock) => onChange(blocks.map((b, i) => i === index ? block : b));
  const openPicker = (callback: (id: string, title: string) => void) => { setQuery(''); setPicker(() => callback); };
  const product = (id: string) => selectedProducts[id] || products.find(p => p.id === id);

  return <div className="space-y-4" dir="rtl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold text-stone-800">صفحه‌ساز مقاله</h2><p className="mt-1 text-xs text-stone-500">بلوک‌ها را جابه‌جا کنید و نتیجه را پیش از انتشار ببینید.</p></div>
      <button type="button" onClick={() => setPreview(!preview)} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700">{preview ? 'بازگشت به ویرایش' : 'پیش‌نمایش محتوا'}</button>
    </div>
    {preview ? <div className="space-y-6 rounded-2xl border border-stone-200 bg-[#faf9f6] p-6">
      {blocks.map((block, i) => <div key={i}>
        {block.type === 'legacyHtml' && <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: block.html }} />}
        {'text' in block && (block.type === 'paragraph' ? <p className="whitespace-pre-wrap leading-8">{previewInline(block.text)}</p> : block.type === 'quote' ? <blockquote className="border-r-4 border-emerald-700 pr-4">{previewInline(block.text)}</blockquote> : <h2 className="text-2xl font-bold">{block.text}</h2>)}
        {block.type === 'list' && <ul className="list-inside list-disc">{block.items.map((item, j) => <li key={j}>{previewInline(item)}</li>)}</ul>}
        {block.type === 'table' && <div className="overflow-x-auto"><table className="w-full border-collapse">{block.rows.map((row, j) => <tr key={j}>{row.map((cell, k) => j === 0 ? <th key={k} className="border p-3">{previewInline(cell)}</th> : <td key={k} className="border p-3">{previewInline(cell)}</td>)}</tr>)}</table></div>}
        {block.type === 'product' && <div className="grid overflow-hidden rounded-[2rem] border border-[#dedbcf] bg-gradient-to-bl from-white to-[#eff8f5] p-5 sm:grid-cols-[1fr_13rem] sm:gap-6"><div className="order-2 flex flex-col justify-center py-4 sm:order-1"><span className="text-sm font-bold text-emerald-800">{product(block.productId)?.category?.title || 'محصول منتخب'}</span><h3 className="my-3 text-2xl font-bold">{product(block.productId)?.title || 'محصول را انتخاب کنید'}</h3><strong className="text-xl text-emerald-800">{product(block.productId) ? `${new Intl.NumberFormat('fa-IR').format(product(block.productId)!.discountPrice || product(block.productId)!.finalPrice)} تومان` : ''}</strong><p className="my-4 line-clamp-3 text-sm leading-7 text-stone-600">{product(block.productId)?.description}</p><a href={`https://d-style.ir/fa/product/${block.productId}`} target="_blank" rel="noreferrer" className="w-fit rounded-2xl bg-emerald-800 px-6 py-3 font-bold text-white">مشاهده و خرید محصول ←</a></div>{product(block.productId)?.images?.[0] && <img className="order-1 aspect-[4/5] w-full rounded-xl object-cover sm:order-2" alt={product(block.productId)?.title} src={getImageUrl(product(block.productId)?.images?.[0])} />}</div>}
        {block.type === 'faq' && <div className="rounded-[2rem] border border-stone-200 bg-white p-5"><h2 className="mb-5 border-b pb-4 text-2xl font-bold">{block.title}</h2>{block.items.map((item, j) => <details key={j} open={j === 0} className="mb-2 rounded-2xl border border-transparent p-4 open:border-stone-200 open:bg-[#faf9f6]"><summary className="flex cursor-pointer items-center gap-3 font-bold"><span className="rounded-full bg-emerald-800 px-3 py-1 text-white">{j + 1}</span>{item.question}</summary><p className="mt-3 pr-12 leading-8">{previewInline(item.answer)}</p></details>)}</div>}
      </div>)}</div> : <>
      {blocks.map((block, index) => <section key={index} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <strong className="text-sm text-emerald-800">{String(index + 1).padStart(2, '0')} · {labels[block.type]}</strong>
          <div className="flex items-center gap-1 text-stone-500">
            <button type="button" aria-label="انتقال به بالا" disabled={index === 0} onClick={() => { const next = [...blocks]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange(next); }} className="rounded p-2 hover:bg-stone-100 disabled:opacity-30"><ArrowUp size={16} /></button>
            <button type="button" aria-label="انتقال به پایین" disabled={index === blocks.length - 1} onClick={() => { const next = [...blocks]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; onChange(next); }} className="rounded p-2 hover:bg-stone-100 disabled:opacity-30"><ArrowDown size={16} /></button>
            <button type="button" aria-label="حذف بلوک" onClick={() => onChange(blocks.filter((_, i) => i !== index))} className="rounded p-2 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button>
          </div>
        </div>
        {(block.type === 'paragraph' || block.type === 'quote') && <InlineText value={block.text} onChange={text => update(index, { ...block, text })} onProductLink={openPicker} />}
        {block.type === 'legacyHtml' && <div><p className="mb-2 text-xs text-stone-500">این بخش از نسخهٔ قبلی مقاله حفظ شده است. HTML آن را می‌توانید ویرایش کنید و بخش‌های جدید را زیر آن بیفزایید.</p><textarea value={block.html} onChange={e => update(index, { ...block, html: e.target.value })} rows={12} dir="ltr" className="w-full rounded-xl border border-stone-200 p-3 font-mono text-xs leading-6" /></div>}
        {block.type === 'heading' && <div className="flex gap-2"><select value={block.level} onChange={e => update(index, { ...block, level: Number(e.target.value) as 2 | 3 })} className="rounded-lg border p-2"><option value={2}>H2</option><option value={3}>H3</option></select><input value={block.text} onChange={e => update(index, { ...block, text: e.target.value })} placeholder="عنوان بخش" className="w-full rounded-lg border p-2" /></div>}
        {block.type === 'list' && <div className="space-y-2"><label className="text-xs"><input type="checkbox" checked={block.ordered} onChange={e => update(index, { ...block, ordered: e.target.checked })} /> فهرست شماره‌دار</label>{block.items.map((item, j) => <div key={j} className="flex gap-2"><input value={item} onChange={e => update(index, { ...block, items: block.items.map((v, k) => k === j ? e.target.value : v) })} className="w-full rounded-lg border p-2" /><button type="button" aria-label="حذف مورد" onClick={() => update(index, { ...block, items: block.items.filter((_, k) => k !== j) })}><Trash2 size={15} /></button></div>)}<button type="button" onClick={() => update(index, { ...block, items: [...block.items, ''] })} className="text-sm text-emerald-800">+ افزودن مورد</button></div>}
        {block.type === 'table' && <div className="space-y-3"><div className="overflow-x-auto"><table className="min-w-full border-collapse"><tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c} className="min-w-48 border border-stone-200 p-2"><InlineText rows={2} value={cell} onChange={value => update(index, { ...block, rows: block.rows.map((rr, ri) => ri === r ? rr.map((v, ci) => ci === c ? value : v) : rr) })} onProductLink={openPicker} /></td>)}</tr>)}</tbody></table></div><div className="flex flex-wrap gap-2 text-sm text-emerald-800"><button type="button" onClick={() => update(index, { ...block, rows: [...block.rows, block.rows[0].map(() => '')] })}>+ سطر</button><button type="button" onClick={() => update(index, { ...block, rows: block.rows.map(row => [...row, '']) })}>+ ستون</button><button type="button" disabled={block.rows.length < 2} onClick={() => update(index, { ...block, rows: block.rows.slice(0, -1) })}>حذف سطر آخر</button><button type="button" disabled={block.rows[0].length < 2} onClick={() => update(index, { ...block, rows: block.rows.map(row => row.slice(0, -1)) })}>حذف ستون آخر</button></div></div>}
        {block.type === 'product' && <div className="flex items-center gap-3"><button type="button" onClick={() => openPicker(id => update(index, { type: 'product', productId: id }))} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white">انتخاب محصول</button><span className="text-sm">{product(block.productId)?.title || block.productId || 'هنوز محصولی انتخاب نشده'}</span></div>}
        {block.type === 'faq' && <div className="space-y-4"><input value={block.title} onChange={e => update(index, { ...block, title: e.target.value })} className="w-full rounded-lg border p-3 font-bold" placeholder="تیتر سوالات متداول" />{block.items.map((item, j) => <div key={j} className="rounded-xl border border-stone-200 bg-stone-50 p-3"><div className="mb-2 flex gap-2"><span className="rounded-full bg-emerald-800 px-3 py-1 text-white">{j + 1}</span><input value={item.question} onChange={e => update(index, { ...block, items: block.items.map((v, k) => k === j ? { ...v, question: e.target.value } : v) })} placeholder="سوال" className="w-full rounded-lg border p-2" /><button type="button" aria-label="حذف سوال" onClick={() => update(index, { ...block, items: block.items.filter((_, k) => k !== j) })}><Trash2 size={16} /></button></div><InlineText value={item.answer} onChange={answer => update(index, { ...block, items: block.items.map((v, k) => k === j ? { ...v, answer } : v) })} onProductLink={openPicker} /></div>)}<button type="button" onClick={() => update(index, { ...block, items: [...block.items, { question: '', answer: '' }] })} className="text-sm text-emerald-800">+ افزودن سوال</button></div>}
      </section>)}
      <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/40 p-4"><p className="mb-3 text-sm font-medium text-emerald-900">افزودن بخش جدید</p><div className="flex flex-wrap gap-2">{(Object.keys(labels) as BlogBlock['type'][]).filter(type => type !== 'legacyHtml').map(type => <button key={type} type="button" onClick={() => onChange([...blocks, emptyBlock(type)])} className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-3 py-2 text-xs text-emerald-900 hover:bg-emerald-100"><Plus size={13} />{labels[type]}</button>)}</div></div>
    </>}
    {picker && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setPicker(null)}><div className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl" onClick={e => e.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h3 className="font-bold">انتخاب محصول فروشگاه</h3><button type="button" onClick={() => setPicker(null)}>بستن</button></div><div className="mb-3 flex items-center gap-2 rounded-lg border p-2"><Search size={18} /><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="جست‌وجوی نام محصول" className="w-full outline-none" /></div><div className="space-y-2">{products.map(p => <button key={p.id} type="button" onClick={() => { picker(p.id, p.title); setPicker(null); }} className="flex w-full items-center gap-3 rounded-xl border p-2 text-right hover:bg-emerald-50"><img src={getImageUrl(p.images?.[0])} alt="" className="h-12 w-12 rounded-lg object-cover" /><span className="text-sm">{p.title}</span></button>)}</div></div></div>}
  </div>;
}
