import {
  campaignListSchema,
  campaignSchema,
  optionSchema,
  type CampaignInput,
  type CampaignPatch,
  type CampaignQuery,
} from '@adledger/schemas'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { request, send } from '@/shared/lib/http'

const optionsSchema = optionSchema.array()

export const useCampaigns = (query: MaybeRefOrGetter<CampaignQuery>) =>
  useQuery({
    queryKey: ['campaigns', 'list', query],
    queryFn: ({ signal }) =>
      request(campaignListSchema, '/campaigns', { query: toValue(query), signal }),
    placeholderData: keepPreviousData,
  })

export const useCampaign = (id: MaybeRefOrGetter<string>) =>
  useQuery({
    queryKey: ['campaigns', 'one', id],
    queryFn: ({ signal }) => request(campaignSchema, `/campaigns/${toValue(id)}`, { signal }),
  })

export const useCampaignOptions = (
  clientId?: MaybeRefOrGetter<string[] | undefined>,
  enabled: MaybeRefOrGetter<boolean> = true,
) =>
  useQuery({
    queryKey: ['campaigns', 'options', computed(() => toValue(clientId) ?? null)],
    queryFn: ({ signal }) =>
      request(optionsSchema, '/campaigns/options', {
        query: { clientId: toValue(clientId) },
        signal,
      }),
    enabled,
  })

/** A campaign shows up in lists, totals, clients and stats, so everything is refreshed. */
export function useSaveCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CampaignInput | CampaignPatch }) =>
      id
        ? request(campaignSchema, `/campaigns/${id}`, { method: 'PATCH', body: input })
        : request(campaignSchema, '/campaigns', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

export function useDeleteCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => send(`/campaigns/${id}`, { method: 'DELETE' }),
    // only marks data as stale: refetching now would ask for the deleted campaign itself
    onSuccess: () => queryClient.invalidateQueries({ refetchType: 'none' }),
  })
}
