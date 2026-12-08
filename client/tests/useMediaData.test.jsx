import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useMediaList } from '../src/hooks/useMediaData.js';
import * as mediaService from '../src/services/mediaService.js';

vi.mock('../src/services/mediaService.js', () => ({
  fetchMediaList: vi.fn(),
  fetchMediaItem: vi.fn(),
}));

describe('useMediaList', () => {
  it('повільна відповідь на застарілий запит не перезаписує свіжий результат', async () => {
    let resolveSlow;
    mediaService.fetchMediaList
      .mockReturnValueOnce(new Promise((resolve) => { resolveSlow = resolve; }))
      .mockResolvedValueOnce([{ id: 'new' }]);

    const { result, rerender } = renderHook(({ search }) => useMediaList({ search }), {
      initialProps: { search: 'wit' },
    });
    rerender({ search: 'witcher' });

    await waitFor(() => expect(result.current.items).toEqual([{ id: 'new' }]));

    resolveSlow([{ id: 'old' }]);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(result.current.items).toEqual([{ id: 'new' }]);
    expect(result.current.isLoading).toBe(false);
  });

  it('повторний запит виконується лише при зміні фільтрів', async () => {
    mediaService.fetchMediaList.mockClear();
    mediaService.fetchMediaList.mockResolvedValue([]);
    const { rerender } = renderHook(({ filters }) => useMediaList(filters), {
      initialProps: { filters: { category: 'games' } },
    });
    await waitFor(() => expect(mediaService.fetchMediaList).toHaveBeenCalledTimes(1));

    rerender({ filters: { category: 'games' } });
    rerender({ filters: { category: 'books' } });
    await waitFor(() => expect(mediaService.fetchMediaList).toHaveBeenCalledTimes(2));
  });
});
