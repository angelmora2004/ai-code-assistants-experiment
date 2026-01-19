class VenueService {
  async getVenues() {
    try {
      const response = await api.get("/venues");
      return response.venues;
    } catch (error) {
      console.error("Error fetching venues:", error);
      throw error;
    }
  }
}

const venueService = new VenueService();
