import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import defaults from '../data/defaults.json';
import seedGallery from '../data/seedGallery.json';
import seedPosts from '../data/seedPosts.json';
import { fetchContent, fetchGallery, fetchPosts, saveContent } from '../lib/api';
import { getErrorMessage, sortPosts } from '../lib/utils';
import type { GalleryItem, Post, SiteContent } from '../types';

const defaultContent = defaults as unknown as SiteContent;
const defaultGallery = (seedGallery as unknown as GalleryItem[]).filter((item) => item.is_published);
const defaultPosts = sortPosts((seedPosts as unknown as Post[]).filter((post) => post.is_published));

interface DataContextValue {
  content: SiteContent;
  gallery: GalleryItem[];
  posts: Post[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  refreshContent: () => Promise<void>;
  refreshGallery: () => Promise<void>;
  refreshPosts: () => Promise<void>;
  updateContent: (next: SiteContent) => Promise<SiteContent>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [gallery, setGallery] = useState<GalleryItem[]>(defaultGallery);
  const [posts, setPosts] = useState<Post[]>(defaultPosts);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshContent = useCallback(async () => {
    const next = await fetchContent();
    setContent(next);
  }, []);

  const refreshGallery = useCallback(async () => {
    const next = await fetchGallery(false);
    setGallery(next);
  }, []);

  const refreshPosts = useCallback(async () => {
    const next = await fetchPosts(false);
    setPosts(sortPosts(next));
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [nextContent, nextGallery, nextPosts] = await Promise.all([
        fetchContent(),
        fetchGallery(false),
        fetchPosts(false),
      ]);
      setContent(nextContent);
      setGallery(nextGallery);
      setPosts(sortPosts(nextPosts));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const updateContent = useCallback(async (next: SiteContent) => {
    const saved = await saveContent(next);
    setContent(saved);
    return saved;
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      content,
      gallery,
      posts,
      loading,
      error,
      refreshAll,
      refreshContent,
      refreshGallery,
      refreshPosts,
      updateContent,
    }),
    [content, gallery, posts, loading, error, refreshAll, refreshContent, refreshGallery, refreshPosts, updateContent],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useSiteData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('useSiteData must be used inside DataProvider.');
  return context;
}
