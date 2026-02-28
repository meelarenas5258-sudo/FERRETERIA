/**
 * Synchronization Dashboard — Real-time sync statistics and history
 * 
 * Shows sync performance metrics, history, and conflict resolution details
 */

import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, FlatList } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useSyncHistory } from "@/contexts/SyncHistoryContext";
import { useOffline } from "@/contexts/OfflineContext";

export default function SyncDashboardScreen() {
  const { events, stats, clearHistory } = useSyncHistory();
  const { isOnline, syncPendingOperations } = useOffline();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await syncPendingOperations();
    setRefreshing(false);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString("es-MX");
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Text className="text-2xl font-bold text-foreground mb-2">📊 Sincronización</Text>
          <View className="flex-row items-center gap-2">
            <View className={`w-3 h-3 rounded-full ${isOnline ? "bg-success" : "bg-error"}`} />
            <Text className="text-sm text-muted">{isOnline ? "Conectado" : "Sin conexión"}</Text>
          </View>
        </View>

        {/* Statistics Cards */}
        <View className="p-4 gap-3">
          <View className="grid grid-cols-2 gap-3">
            {/* Total Syncs */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <Text className="text-xs text-muted mb-1">Total Syncs</Text>
              <Text className="text-2xl font-bold text-foreground">{stats.totalSyncs}</Text>
            </View>

            {/* Success Rate */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <Text className="text-xs text-muted mb-1">Éxito</Text>
              <Text className="text-2xl font-bold text-success">
                {stats.totalSyncs > 0 ? Math.round((stats.successfulSyncs / stats.totalSyncs) * 100) : 0}%
              </Text>
            </View>

            {/* Failed Syncs */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <Text className="text-xs text-muted mb-1">Errores</Text>
              <Text className="text-2xl font-bold text-error">{stats.failedSyncs}</Text>
            </View>

            {/* Avg Sync Time */}
            <View className="bg-surface rounded-lg p-4 border border-border">
              <Text className="text-xs text-muted mb-1">Tiempo Promedio</Text>
              <Text className="text-2xl font-bold text-foreground">{stats.averageSyncTime}ms</Text>
            </View>
          </View>

          {/* Conflicts Resolved */}
          <View className="bg-surface rounded-lg p-4 border border-border">
            <Text className="text-sm font-semibold text-foreground mb-2">Conflictos Resueltos</Text>
            <Text className="text-3xl font-bold text-primary">{stats.conflictsResolved}</Text>
            {stats.lastSyncTime && (
              <Text className="text-xs text-muted mt-2">
                Última sync: {formatTime(stats.lastSyncTime)}
              </Text>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View className="px-4 gap-2 mb-4">
          <TouchableOpacity
            onPress={onRefresh}
            className="bg-primary rounded-lg p-3 items-center"
            disabled={refreshing}
          >
            <Text className="text-white font-semibold">
              {refreshing ? "Sincronizando..." : "🔄 Forzar Sincronización"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => clearHistory()}
            className="bg-surface border border-border rounded-lg p-3 items-center"
          >
            <Text className="text-foreground font-semibold">🗑️ Limpiar Historial</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Events */}
        <View className="px-4 mb-4">
          <Text className="text-lg font-bold text-foreground mb-3">Historial Reciente</Text>

          {events.length === 0 ? (
            <View className="bg-surface rounded-lg p-4 items-center border border-border">
              <Text className="text-muted">No hay eventos de sincronización</Text>
            </View>
          ) : (
            <FlatList
              scrollEnabled={false}
              data={events.slice(0, 20)}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View className="bg-surface rounded-lg p-3 mb-2 border border-border">
                  <View className="flex-row justify-between items-start mb-1">
                    <Text className="text-sm font-semibold text-foreground">
                      {item.type === "sync_start" && "🔄 Iniciando"}
                      {item.type === "sync_success" && "✅ Éxito"}
                      {item.type === "sync_error" && "❌ Error"}
                      {item.type === "conflict_resolved" && "⚔️ Conflicto"}
                    </Text>
                    <Text className="text-xs text-muted">{formatTime(item.timestamp)}</Text>
                  </View>
                  <Text className="text-xs text-muted">
                    {item.itemsCount} items • {item.duration}ms
                  </Text>
                  {item.error && <Text className="text-xs text-error mt-1">{item.error}</Text>}
                </View>
              )}
            />
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
