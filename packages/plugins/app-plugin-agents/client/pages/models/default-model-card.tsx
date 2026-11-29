/**
 * The default chat model: what new agents, and agents with no model of their own, answer with. One select of every
 * chat model an enabled service offers, as "service / model".
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { agentsKeys } from '../../api/keys.js';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useModelProviders } from '../../online/use-model-providers.js';
import { ProviderAvatar } from './provider-avatar.js';

const SEPARATOR = '\u0000';
const keyOf = (modelService: string, model: string) =>
  `${modelService}${SEPARATOR}${model}`;

export function DefaultModelCard({
  canManage,
}: {
  readonly canManage: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const providers = useModelProviders();
  const catalog = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
  });
  const defaults = useQuery({
    queryKey: agentsKeys.defaultModels,
    queryFn: () => api.defaultModels(),
  });
  const save = useMutation({
    mutationFn: (value: string) => {
      const [modelService = '', model = ''] = value.split(SEPARATOR);
      return api.setDefaultChatModel({ modelService, model });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      notify.success(
        t('defaultModel.saved', {
          model: saved.effectiveChat
            ? `${saved.effectiveChat.serviceTitle} / ${saved.effectiveChat.modelLabel}`
            : '',
        }),
      );
    },
    onError: (error) => notify.error(error),
  });
  const services = catalog.data?.services ?? [];
  const current = defaults.data?.effectiveChat ?? null;
  const items = services.flatMap((service) =>
    service.models.map((model) => ({
      value: keyOf(service.name, model.value),
      label: `${service.title} / ${model.label}`,
    })),
  );
  const providerTitle = (name: string) =>
    providers.find((provider) => provider.name === name)?.title ?? name;
  const currentService = services.find(
    (service) => service.name === current?.modelService,
  );

  return (
    <section
      aria-labelledby='ag-default-model'
      className='flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between'
    >
      <div className='min-w-0'>
        <h2 id='ag-default-model' className='text-sm font-medium'>
          {t('defaultModel.title')}
        </h2>
        <p className='text-sm text-muted-foreground'>
          {current ? t('defaultModel.description') : t('defaultModel.none')}
        </p>
      </div>
      {items.length > 0 ? (
        <Select
          items={items}
          value={current ? keyOf(current.modelService, current.model) : null}
          disabled={!canManage || save.isPending}
          onValueChange={(value: string | null) => {
            if (value) save.mutate(value);
          }}
        >
          <SelectTrigger
            aria-label={t('defaultModel.title')}
            className='w-full font-mono text-xs sm:w-64'
          >
            {currentService ? (
              <ProviderAvatar
                provider={providerTitle(currentService.provider)}
                size='sm'
                className='size-5 text-[0.625rem]'
              />
            ) : null}
            <SelectValue />
          </SelectTrigger>
          <SelectContent className='w-auto min-w-(--anchor-width)'>
            {services.map((service) => (
              <SelectGroup key={service.name}>
                <SelectLabel>{service.title}</SelectLabel>
                {service.models.map((model) => (
                  <SelectItem
                    key={model.value}
                    value={keyOf(service.name, model.value)}
                    className='font-mono text-xs'
                  >
                    {`${service.title} / ${model.label}`}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </section>
  );
}
