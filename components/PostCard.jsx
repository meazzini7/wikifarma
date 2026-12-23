import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import { categoryLabel } from '@/lib/categories';

export default function PostCard({ item, showTag = true, excerpt = false, children }) {
  return (
    <Link href={item.href || `/${item.slug}`} className="card" prefetch={false}>
      <SafeImage src={item.image_url} category={item.category} alt={item.title} className="card-img" />
      <div className="card-body">
        {showTag && item.category ? <span className="card-tag">{categoryLabel(item.category)}</span> : null}
        <h3>{item.title}</h3>
        {excerpt && item.excerpt ? <p>{item.excerpt}</p> : null}
        {children}
      </div>
    </Link>
  );
}
