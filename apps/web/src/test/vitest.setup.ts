import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

vi.mock("next/image", async () => {
  const React = await import("react");

  return {
    default: ({
      src,
      alt,
      className,
      onError,
      sizes,
      fill,
      preload,
      ...props
    }: {
      src: string | { src: string };
      alt: string;
      className?: string;
      onError?: (event: { currentTarget: HTMLImageElement }) => void;
      sizes?: string;
      fill?: boolean;
      preload?: boolean;
    } & Record<string, unknown>) =>
      React.createElement("img", {
        src: typeof src === "string" ? src : src.src,
        alt,
        className,
        onError,
        "data-sizes": sizes,
        "data-fill": fill ? "true" : undefined,
        "data-preload": preload ? "true" : undefined,
        ...props,
      }),
  };
});

vi.mock("next/link", async () => {
  const React = await import("react");

  return {
    default: ({
      href,
      children,
      ...props
    }: {
      href: string;
      children: React.ReactNode;
    } & Record<string, unknown>) => React.createElement("a", { href, ...props }, children),
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/",
}));

vi.mock("embla-carousel-react", async () => {
  const React = await import("react");

  type Listener = () => void;

  interface MockEmblaApi {
    selectedScrollSnap: () => number;
    scrollTo: (index: number) => void;
    scrollPrev: () => void;
    scrollNext: () => void;
    on: (event: string, callback: Listener) => MockEmblaApi;
    off: (event: string, callback: Listener) => MockEmblaApi;
    reInit: () => void;
  }

  const useMockEmblaCarousel = () => {
    const ref = React.useRef<HTMLDivElement | null>(null);
    const listeners = React.useRef(new Set<Listener>());
    const index = React.useRef(0);

    const api = React.useMemo<MockEmblaApi>(() => {
      const slideCount = () => ref.current?.firstElementChild?.children.length ?? 1;
      const notify = () => {
        for (const listener of listeners.current) {
          listener();
        }
      };
      const scrollTo = (next: number) => {
        index.current = next;
        notify();
      };

      const api: MockEmblaApi = {
        selectedScrollSnap: () => index.current,
        scrollTo,
        scrollPrev: () => {
          const count = slideCount();
          index.current = (index.current - 1 + count) % count;
          notify();
        },
        scrollNext: () => {
          index.current = (index.current + 1) % slideCount();
          notify();
        },
        on: (event, callback) => {
          void event;
          listeners.current.add(callback);
          return api;
        },
        off: (event, callback) => {
          void event;
          listeners.current.delete(callback);
          return api;
        },
        reInit: () => {},
      };

      return api;
    }, []);

    return [ref, api] as const;
  };

  return {
    default: useMockEmblaCarousel,
    useEmblaCarousel: useMockEmblaCarousel,
  };
});

afterEach(() => {
  cleanup();
});
