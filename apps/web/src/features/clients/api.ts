import {
  clientFacetsSchema,
  clientListSchema,
  clientSchema,
  optionSchema,
  type ClientInput,
  type ClientQuery,
} from '@adledger/schemas'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toValue, type MaybeRefOrGetter } from 'vue'
import { request } from '@/shared/lib/http'

const optionsSchema = optionSchema.array()

export const useClients = (query: MaybeRefOrGetter<ClientQuery>) =>
  useQuery({
    queryKey: ['clients', 'list', query],
    queryFn: ({ signal }) =>
      request(clientListSchema, '/clients', { query: toValue(query), signal }),
    placeholderData: keepPreviousData,
  })

export const useClient = (id: MaybeRefOrGetter<string>) =>
  useQuery({
    queryKey: ['clients', 'one', id],
    queryFn: ({ signal }) => request(clientSchema, `/clients/${toValue(id)}`, { signal }),
  })

export const useClientOptions = (enabled: MaybeRefOrGetter<boolean> = true) =>
  useQuery({
    queryKey: ['clients', 'options'],
    queryFn: ({ signal }) => request(optionsSchema, '/clients/options', { signal }),
    enabled,
  })

/** Industries and countries in use, for filters and the form. */
export const useClientFacets = () =>
  useQuery({
    queryKey: ['clients', 'facets'],
    queryFn: ({ signal }) => request(clientFacetsSchema, '/clients/facets', { signal }),
  })

export function useSaveClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ClientInput }) =>
      id
        ? request(clientSchema, `/clients/${id}`, { method: 'PATCH', body: input })
        : request(clientSchema, '/clients', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
