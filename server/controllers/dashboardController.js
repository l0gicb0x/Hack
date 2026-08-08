export const getDashboardSummary = async (req, res) => {
  try {
    // For Phase 3 foundation: Return aggregated dashboard metrics structure
    // This structure will automatically aggregate live Mongoose models in later phases
    const summary = {
      stats: {
        activeCampaigns: 4,
        totalReliefCamps: 12,
        totalRefugeesHoused: 4850,
        activeVolunteers: 142,
        totalDonations: 125400,
        lowStockAlerts: 3,
      },
      inventoryByCategory: [
        { name: 'Food', quantity: 1450, unit: 'Kg' },
        { name: 'Water', quantity: 3200, unit: 'Liters' },
        { name: 'Medical', quantity: 680, unit: 'Kits' },
        { name: 'Shelter', quantity: 410, unit: 'Tents' },
        { name: 'Blankets', quantity: 950, unit: 'Pcs' },
      ],
      campStatusDistribution: [
        { name: 'High Urgency (Red)', value: 3, color: '#dc2626' },
        { name: 'Moderate (Yellow)', value: 5, color: '#ca8a04' },
        { name: 'Stable (Green)', value: 4, color: '#16a34a' },
      ],
      recentDispatches: [
        { id: 'DISP-8901', camp: 'Northern Hope Camp', items: 'Medical Kits (50), Water (200L)', status: 'in_transit', timestamp: '2026-08-07T08:30:00Z' },
        { id: 'DISP-8900', camp: 'Coastal Shelter #2', items: 'Blankets (100), Tents (20)', status: 'delivered', timestamp: '2026-08-07T06:15:00Z' },
        { id: 'DISP-8899', camp: 'East River Relief Center', items: 'Food Rations (300Kg)', status: 'packed', timestamp: '2026-08-07T05:00:00Z' },
        { id: 'DISP-8898', camp: 'Central Haven', items: 'First Aid Supplies (30)', status: 'reserved', timestamp: '2026-08-06T21:45:00Z' },
      ],
      lowStockItems: [
        { id: 'INV-102', item: 'Insulin Vials', category: 'Medical', current: 15, threshold: 50, urgency: 'red' },
        { id: 'INV-105', item: 'Drinking Water (5L)', category: 'Water', current: 80, threshold: 200, urgency: 'yellow' },
        { id: 'INV-110', item: 'Emergency Blankets', category: 'Blankets', current: 45, threshold: 100, urgency: 'yellow' },
      ],
    };

    return res.status(200).json(summary);
  } catch (error) {
    console.error('[Dashboard Summary Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch dashboard summary metrics' });
  }
};
