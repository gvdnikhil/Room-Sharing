import { isAxiosError } from 'axios';

// The reason given by the backend, when there is one to show
export const errorMessage = (error: unknown) => {
    const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
    return typeof detail === 'string' ? detail : 'Something went wrong. Please try again.';
};
