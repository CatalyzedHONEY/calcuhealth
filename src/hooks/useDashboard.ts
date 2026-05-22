import { useEffect, useState } from "react"

type DashboardData = {

  todayAppointments: number

  queueCount: number

  upcomingCount: number

  doctorLoad: number

}

export function useDashboard() {

  const [

    data,

    setData

  ] = useState<DashboardData>({

    todayAppointments: 0,

    queueCount: 0,

    upcomingCount: 0,

    doctorLoad: 0

  })

  const [

    loading,

    setLoading

  ] = useState(true)

  async function load() {

    try {

      setLoading(true)

      setData({

        todayAppointments: 14,

        queueCount: 6,

        upcomingCount: 22,

        doctorLoad: 78

      })

    }

    finally {

      setLoading(false)

    }

  }

  useEffect(() => {

    load()

  }, [])

  return {

    data,

    loading,

    refresh: load

  }

}