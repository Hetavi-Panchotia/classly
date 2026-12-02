import { renderHook, act } from '@testing-library/react-hooks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from '../../src/api/axios';
import { useSubjects } from '../../src/hooks/useSubjects';

jest.mock('../../src/api/axios');

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useSubjects hook', () => {
  it('fetches subjects successfully', async () => {
    const mockData = [{ id: 1, name: 'Math' }];
    (axios.get).mockResolvedValueOnce({ data: mockData });

    const { result, waitFor } = renderHook(() => useSubjects(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => result.current.isSuccess);
    expect(result.current.data).toEqual(mockData);
    expect(axios.get).toHaveBeenCalledWith('/api/subjects');
  });
});
