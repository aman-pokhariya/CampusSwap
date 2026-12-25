import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { authApi } from "../api/auth.api";
import { isApiAnswer } from "../api/sleepingServer";

// Runs when the app loads: asks the server who the cookie belongs to. Only the API itself can say that nobody
// is logged in (401) or that the account is suspended (403). Any other failure just means we don't know yet.
export const hydrateCurrentUser = createAsyncThunk("auth/hydrate", async (_, { rejectWithValue }) => {
  try {
    const { user } = await authApi.me();
    return user;
  } catch ({ response }) {
    const loggedOut = isApiAnswer(response) && [401, 403].includes(response.status);
    return rejectWithValue({ unreachable: !loggedOut });
  }
});

const authSlice = createSlice({
  name: "auth",
  // unreachable: the server never told us who is logged in.
  initialState: { user: null, loading: true, unreachable: false },
  reducers: {
    setCurrentUser: (state, action) => {
      state.user = action.payload;
      state.loading = false;
      state.unreachable = false;
    },
    clearCurrentUser: (state) => {
      state.user = null;
      state.loading = false;
      state.unreachable = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateCurrentUser.pending, (state) => {
        state.loading = true;
        state.unreachable = false;
      })
      // Not loading any more: someone logged in while this was on its way, and that is newer.
      .addCase(hydrateCurrentUser.fulfilled, (state, action) => {
        if (!state.loading) return;
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(hydrateCurrentUser.rejected, (state, action) => {
        if (!state.loading) return;
        state.loading = false;
        state.user = null;
        state.unreachable = action.payload.unreachable;
      });
  },
});

export const { setCurrentUser, clearCurrentUser } = authSlice.actions;
export default authSlice.reducer;
