import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

// POST /api/club/onboarding — guarda el paso del wizard y devuelve club_id
export async function POST(request: NextRequest) {
  const supabase = createServerClient();
  const body = await request.json();
  const { step, club_id, data } = body;

  try {
    switch (step) {
      case 1: {
        // Paso 1: crear o actualizar info del club
        const { name, address, city, province, phone, logo_url, description } = data;

        if (!name || !city || !province) {
          return NextResponse.json({ error: 'Nombre, ciudad y provincia son requeridos' }, { status: 400 });
        }

        let clubId = club_id;

        if (clubId) {
          // Actualizar club existente
          const { error } = await supabase
            .from('clubs')
            .update({ name, address, city, province, phone, logo_url, description, updated_at: new Date().toISOString() })
            .eq('id', clubId);

          if (error) throw error;
        } else {
          // Crear nuevo club
          const { data: newClub, error } = await supabase
            .from('clubs')
            .insert({ name, address, city, province, phone, logo_url, description, onboarding_completed: false })
            .select('id')
            .single();

          if (error) throw error;
          clubId = newClub.id;
        }

        // Registrar paso completado
        await supabase
          .from('club_onboarding_progress')
          .upsert({ club_id: clubId, step_completed: 1, completed_at: new Date().toISOString() }, { onConflict: 'club_id,step_completed' });

        return NextResponse.json({ club_id: clubId });
      }

      case 2: {
        // Paso 2: configurar canchas
        if (!club_id) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 });
        const { courts } = data;

        if (!courts || courts.length === 0) {
          return NextResponse.json({ error: 'Debe agregar al menos una cancha' }, { status: 400 });
        }

        // Eliminar canchas anteriores y reinsertar
        await supabase.from('club_courts').delete().eq('club_id', club_id);

        const courtsToInsert = courts.map((c: { name: string; court_type: string; surface: string }) => ({
          club_id,
          name: c.name,
          court_type: c.court_type,
          surface: c.surface,
        }));

        const { error } = await supabase.from('club_courts').insert(courtsToInsert);
        if (error) throw error;

        await supabase
          .from('club_onboarding_progress')
          .upsert({ club_id, step_completed: 2, completed_at: new Date().toISOString() }, { onConflict: 'club_id,step_completed' });

        return NextResponse.json({ club_id });
      }

      case 3: {
        // Paso 3: horarios
        if (!club_id) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 });
        const { hours } = data;

        await supabase.from('club_hours').delete().eq('club_id', club_id);

        const openDays = hours.filter((h: { is_open: boolean }) => h.is_open);
        if (openDays.length === 0) {
          return NextResponse.json({ error: 'Debe tener al menos un día de operación' }, { status: 400 });
        }

        const hoursToInsert = hours.map((h: { day_of_week: number; is_open: boolean; open_time: string; close_time: string }) => ({
          club_id,
          day_of_week: h.day_of_week,
          is_open: h.is_open,
          open_time: h.open_time,
          close_time: h.close_time,
        }));

        const { error } = await supabase.from('club_hours').insert(hoursToInsert);
        if (error) throw error;

        await supabase
          .from('club_onboarding_progress')
          .upsert({ club_id, step_completed: 3, completed_at: new Date().toISOString() }, { onConflict: 'club_id,step_completed' });

        return NextResponse.json({ club_id });
      }

      case 4: {
        // Paso 4: precios
        if (!club_id) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 });
        const { price_per_hour, has_peak_pricing, peak_price_per_hour, peak_start_time, peak_end_time, has_member_pricing, member_price_per_hour } = data;

        if (!price_per_hour || price_per_hour <= 0) {
          return NextResponse.json({ error: 'Precio por hora requerido' }, { status: 400 });
        }

        const pricingData = {
          club_id,
          price_per_hour,
          peak_price_per_hour: has_peak_pricing ? peak_price_per_hour : null,
          peak_start_time: has_peak_pricing ? peak_start_time : null,
          peak_end_time: has_peak_pricing ? peak_end_time : null,
          member_price_per_hour: has_member_pricing ? member_price_per_hour : null,
          updated_at: new Date().toISOString(),
        };

        const { error } = await supabase
          .from('club_pricing')
          .upsert(pricingData, { onConflict: 'club_id' });

        if (error) throw error;

        await supabase
          .from('club_onboarding_progress')
          .upsert({ club_id, step_completed: 4, completed_at: new Date().toISOString() }, { onConflict: 'club_id,step_completed' });

        return NextResponse.json({ club_id });
      }

      case 5: {
        // Paso 5: pagos (opcional)
        if (!club_id) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 });
        const { skip_payment, public_key, access_token } = data;

        if (!skip_payment) {
          if (!public_key || !access_token) {
            return NextResponse.json({ error: 'Public Key y Access Token son requeridos' }, { status: 400 });
          }

          const { error } = await supabase
            .from('club_mp_config')
            .upsert({ club_id, public_key, access_token, is_active: true, updated_at: new Date().toISOString() }, { onConflict: 'club_id' });

          if (error) throw error;
        }

        // Marcar onboarding como completado
        await supabase
          .from('clubs')
          .update({ onboarding_completed: true, updated_at: new Date().toISOString() })
          .eq('id', club_id);

        await supabase
          .from('club_onboarding_progress')
          .upsert({ club_id, step_completed: 5, completed_at: new Date().toISOString() }, { onConflict: 'club_id,step_completed' });

        return NextResponse.json({ club_id, completed: true });
      }

      default:
        return NextResponse.json({ error: 'Paso inválido' }, { status: 400 });
    }
  } catch (error) {
    console.error('[onboarding API] Error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// GET /api/club/onboarding?club_id=xxx — devuelve el progreso actual
export async function GET(request: NextRequest) {
  const supabase = createServerClient();
  const { searchParams } = new URL(request.url);
  const club_id = searchParams.get('club_id');

  if (!club_id) {
    return NextResponse.json({ error: 'club_id requerido' }, { status: 400 });
  }

  try {
    const [clubRes, progressRes, courtsRes, hoursRes, pricingRes] = await Promise.all([
      supabase.from('clubs').select('*').eq('id', club_id).single(),
      supabase.from('club_onboarding_progress').select('*').eq('club_id', club_id).order('step_completed'),
      supabase.from('club_courts').select('*').eq('club_id', club_id),
      supabase.from('club_hours').select('*').eq('club_id', club_id).order('day_of_week'),
      supabase.from('club_pricing').select('*').eq('club_id', club_id).single(),
    ]);

    if (clubRes.error || !clubRes.data) {
      return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
    }

    const completedSteps = (progressRes.data || []).map((p: { step_completed: number }) => p.step_completed);
    const lastStep = completedSteps.length > 0 ? Math.max(...completedSteps) : 0;

    return NextResponse.json({
      club: clubRes.data,
      completed_steps: completedSteps,
      current_step: Math.min(lastStep + 1, 5),
      courts: courtsRes.data || [],
      hours: hoursRes.data || [],
      pricing: pricingRes.data || null,
    });
  } catch (error) {
    console.error('[onboarding GET] Error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
