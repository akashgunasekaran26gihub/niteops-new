using System.Runtime.InteropServices;
using Microsoft.Extensions.Logging;

namespace NitechSpark.MonitoringAgent.Sensors;

public class Win32IdleSensor : IIdleSensor
{
    private readonly ILogger<Win32IdleSensor> _logger;

    [StructLayout(LayoutKind.Sequential)]
    private struct LASTINPUTINFO
    {
        public uint cbSize;
        public uint dwTime;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

    public Win32IdleSensor(ILogger<Win32IdleSensor> logger)
    {
        _logger = logger;
    }

    public IdleSensorResult GetSystemIdleDuration()
    {
        try
        {
            var lii = new LASTINPUTINFO
            {
                cbSize = (uint)Marshal.SizeOf<LASTINPUTINFO>()
            };

            if (!GetLastInputInfo(ref lii))
            {
                int error = Marshal.GetLastWin32Error();
                string errorMsg = $"GetLastInputInfo failed with Win32 error code {error}.";
                _logger.LogWarning(errorMsg);
                return new IdleSensorResult(0, false, errorMsg);
            }

            // Calculate milliseconds since last input
            // uint dwTime represents the tick count when the last input occurred.
            // (uint)Environment.TickCount handles 32-bit tick rollover correctly via modular arithmetic.
            uint currentTick = (uint)Environment.TickCount;
            uint idleTicks = currentTick >= lii.dwTime 
                ? (currentTick - lii.dwTime) 
                : (uint.MaxValue - lii.dwTime + currentTick);

            double idleSeconds = idleTicks / 1000.0;
            return new IdleSensorResult(idleSeconds, true);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error retrieving system idle duration.");
            return new IdleSensorResult(0, false, ex.Message);
        }
    }
}
