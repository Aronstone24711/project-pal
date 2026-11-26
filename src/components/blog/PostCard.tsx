import { Link } from "react-router-dom";
import { Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { excerpt, formatDate, readingMinutes, type PublicPost } from "@/lib/blog";

const PostCard = ({ post }: { post: PublicPost }) => (
  <li className="rounded-lg glass p-5 transition-colors hover:border-primary/50">
    <h2 className="font-display text-xl font-semibold leading-snug">
      <Link to={`/community/${post.id}`} className="hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{post.title}</Link>
    </h2>
    <p className="mt-2 text-sm text-muted-foreground">{excerpt(post.body)}</p>
    {post.tags.length > 0 && (
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tags">
        {post.tags.map((tag) => (
          <li key={tag}><Link to={`/community?tag=${encodeURIComponent(tag)}`}><Badge variant="outline" className="hover:border-primary">#{tag}</Badge></Link></li>
        ))}
      </ul>
    )}
    <p className="mt-4 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      <span>{post.author_name}</span><span aria-hidden="true">·</span>
      <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time><span aria-hidden="true">·</span>
      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /><span>{readingMinutes(post.body)} min read</span>
    </p>
  </li>
);

export default PostCard;
