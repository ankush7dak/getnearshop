
import axios from "axios";
import { LINKS } from "../../constants/LinksUtility";

const API = `${LINKS.API_BASE_URL}/api/admin`;

const config = {
  withCredentials: true,
};

export const AdminApi = {

  getApplications: async (status = "ALL") => {
    const response = await axios.get(
      `${API}/shop-applications`,
      {
        ...config,
        params: status === "ALL" ? {} : { status },
      }
    );
    return response.data;
  },

  getApplication: async (id) => {
    const response = await axios.get(
      `${API}/shop-applications/${id}`,
      config
    );
    return response.data;
  },

  approveApplication: async (id, remark) => {
    const response = await axios.put(
      `${API}/shop-applications/${id}/approve`,
      { remark },
      config
    );
    return response.data;
  },

  rejectApplication: async (id, remark) => {
    const response = await axios.put(
      `${API}/shop-applications/${id}/reject`,
      { remark },
      config
    );
    return response.data;
  },

  getApprovalHistory: async (id) => {
    const response = await axios.get(
      `${API}/shop-applications/${id}/history`,
      config
    );
    return response.data;
  },

  getAllHistory: async () => {
    const response = await axios.get(
      `${API}/shop-applications/history`,
      config
    );
    return response.data;
  },
};

export default AdminApi;
