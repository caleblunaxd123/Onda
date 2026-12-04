using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Onda.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class StationBlocks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsBlocked",
                table: "Stations",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsPriority",
                table: "StationReports",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "BlockedStations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StationUuid = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    StreamUrlNormalized = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: true),
                    HomepageNormalized = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: true),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BlockedStations", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Stations_IsBlocked",
                table: "Stations",
                column: "IsBlocked",
                filter: "[IsBlocked] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_StationReports_IsPriority_CreatedAt",
                table: "StationReports",
                columns: new[] { "IsPriority", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_BlockedStations_HomepageNormalized",
                table: "BlockedStations",
                column: "HomepageNormalized",
                filter: "[HomepageNormalized] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_BlockedStations_StationUuid",
                table: "BlockedStations",
                column: "StationUuid",
                filter: "[StationUuid] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_BlockedStations_StreamUrlNormalized",
                table: "BlockedStations",
                column: "StreamUrlNormalized",
                filter: "[StreamUrlNormalized] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BlockedStations");

            migrationBuilder.DropIndex(
                name: "IX_Stations_IsBlocked",
                table: "Stations");

            migrationBuilder.DropIndex(
                name: "IX_StationReports_IsPriority_CreatedAt",
                table: "StationReports");

            migrationBuilder.DropColumn(
                name: "IsBlocked",
                table: "Stations");

            migrationBuilder.DropColumn(
                name: "IsPriority",
                table: "StationReports");
        }
    }
}
