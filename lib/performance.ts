/**
 * Performance Optimization Utilities
 * 
 * Tools for profiling, memoization, and performance monitoring
 */

import { useMemo, useCallback, useRef, useEffect } from 'react';

/**
 * Performance Metrics Tracker
 */
export class PerformanceMetrics {
  private static metrics: Map<string, number[]> = new Map();

  static mark(label: string) {
    if (typeof performance !== 'undefined' && performance.mark) {
      performance.mark(`${label}-start`);
    }
  }

  static measure(label: string) {
    if (typeof performance !== 'undefined' && performance.measure) {
      try {
        performance.measure(label, `${label}-start`);
        const measure = performance.getEntriesByName(label)[0];
        if (measure) {
          if (!this.metrics.has(label)) {
            this.metrics.set(label, []);
          }
          this.metrics.get(label)!.push(measure.duration);
        }
      } catch (e) {
        console.warn(`Failed to measure ${label}:`, e);
      }
    }
  }

  static getStats(label: string) {
    const values = this.metrics.get(label) || [];
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const median = sorted[Math.floor(sorted.length / 2)];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const p99 = sorted[Math.floor(sorted.length * 0.99)];

    return { avg, median, p95, p99, min: sorted[0], max: sorted[sorted.length - 1], count: values.length };
  }

  static reset(label?: string) {
    if (label) {
      this.metrics.delete(label);
    } else {
      this.metrics.clear();
    }
  }
}

/**
 * Hook: Memoize expensive computations with dependency tracking
 */
export function useMemoized<T>(factory: () => T, deps: React.DependencyList, label?: string) {
  return useMemo(() => {
    if (label) PerformanceMetrics.mark(label);
    const result = factory();
    if (label) PerformanceMetrics.measure(label);
    return result;
  }, deps);
}

/**
 * Hook: Debounced callback for expensive operations
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number,
  deps: React.DependencyList
): T {
  const timeoutRef = useRef<NodeJS.Timeout>();

  return useCallback(
    (...args: any[]) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => callback(...args), delay);
    },
    deps
  ) as T;
}

/**
 * Hook: Throttled callback for frequent operations
 */
export function useThrottledCallback<T extends (...args: any[]) => any>(
  callback: T,
  interval: number,
  deps: React.DependencyList
): T {
  const lastRunRef = useRef<number>(0);

  return useCallback(
    (...args: any[]) => {
      const now = Date.now();
      if (now - lastRunRef.current >= interval) {
        lastRunRef.current = now;
        callback(...args);
      }
    },
    deps
  ) as T;
}

/**
 * Hook: Monitor render performance
 */
export function useRenderPerformance(componentName: string) {
  useEffect(() => {
    PerformanceMetrics.mark(`render-${componentName}`);
    return () => {
      PerformanceMetrics.measure(`render-${componentName}`);
    };
  }, [componentName]);
}

/**
 * Hook: Measure component mount time
 */
export function useMountTime(componentName: string) {
  useEffect(() => {
    PerformanceMetrics.mark(`mount-${componentName}`);
    return () => {
      PerformanceMetrics.measure(`mount-${componentName}`);
      const stats = PerformanceMetrics.getStats(`mount-${componentName}`);
      if (stats) {
        console.log(`[Perf] ${componentName} mount time: ${stats.avg.toFixed(2)}ms (avg)`);
      }
    };
  }, [componentName]);
}

/**
 * Get all performance metrics
 */
export function getAllMetrics() {
  const metrics: Record<string, any> = {};
  // Iterate through all metrics and collect stats
  const keys = Array.from((PerformanceMetrics as any).metrics.keys());
  keys.forEach((key) => {
    metrics[key] = PerformanceMetrics.getStats(key);
  });
  return metrics;
}
