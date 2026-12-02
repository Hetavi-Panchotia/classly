import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from '../../src/api/axios';
import { useSubjects } from '../../src/hooks/useSubjects';

jest.mock('../../src/api/axios');

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
  return ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useSubjects hook', () => {
  it('fetches subjects successfully', async () => {
    const mockSubjects = [{ _id: '1', subjectName: 'Mathematics', subjectCode: 'MATH101' }];
    axios.get.mockResolvedValueOnce({ data: { success: true, data: { subjects: mockSubjects } } });

    const { result } = renderHook(() => useSubjects(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockSubjects);
    expect(axios.get).toHaveBeenCalledWith('/api/subjects');
  });
});
