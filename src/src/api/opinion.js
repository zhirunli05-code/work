import axios from 'axios';

const request = axios.create({
  baseURL: '/api',
  timeout: 5000
});

export const getEvents = () => request.get('/events');
export const getEventDetail = (id) => request.get(`/event/${id}`);
export const getHotNews = () => request.get('/hot-news');
export const analyzeSubtext = (payload) => request.post('/analyze', payload);
export const getMoralQuestions = () => request.get('/moral-qs');
