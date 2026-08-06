// services/meetingService.js
// -----------------------------------------------------------------------
// Purpose: All HTTP calls related to meetings.
// -----------------------------------------------------------------------

import api from "./api";

export const createMeeting = async (title) => {
  const { data } = await api.post("/meetings", { title });
  return data.data.meeting;
};

export const getMeetingByRoomId = async (roomId) => {
  const { data } = await api.get(`/meetings/${roomId}`);
  return data.data.meeting;
};

export const joinMeeting = async (roomId) => {
  const { data } = await api.post(`/meetings/${roomId}/join`);
  return data.data.meeting;
};

export const getMeetingHistory = async () => {
  const { data } = await api.get("/meetings/history");
  return data.data.meetings;
};

export const deleteMeeting = async (roomId) => {
  const { data } = await api.delete(`/meetings/${roomId}`);
  return data;
};
